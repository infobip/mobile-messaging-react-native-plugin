//
//  InAppDisplayMonitor.ts
//  MobileMessagingReactNative
//
//  Copyright (c) 2016-2026 Infobip Limited
//  Licensed under the Apache License, Version 2.0
//

import {AppState, Platform, Settings} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  mobileMessaging,
  type MobileMessagingReactNative,
} from 'infobip-mobile-messaging-react-native-plugin';
import mobileMessagingConfig from '../constants/MobileMessagingConfig';
import {
  generateSignedJWT,
  setCurrentUserJwt,
  testConfig,
} from '../utils/JWTUtils';

type Message = MobileMessagingReactNative.Message;

export interface InAppDisplayEvent {
  date: Date;
  text: string;
}

export interface ScheduledChange {
  enabled: boolean;
  fireDate: number;
  reason: string;
}

/** Settings applied when the SDK starts. Change them, then kill and relaunch the app. */
export interface StartupSettings {
  /** Changed on every SDK restart and kept, so the next launch uses the same configuration and doesn't restart again. */
  restartCount?: number;
  /** Passed as `fullFeaturedInAppDisplayEnabled: false` in the init configuration. */
  startDisabled: boolean;
  /** Seconds after the SDK start after which the display gets enabled, simulating a login. 0 means off. */
  autoEnableDelay: number;
}

export const autoEnableDelayOptions = [0, 10, 30, 60];

const startupSettingsKey = 'inAppDisplayTest.startupSettings';
/** Written by the iOS app delegate right before a popup or fullscreen in-app is presented. */
const lastPresentedKey = 'InAppDisplayTest.lastPresented';
/** Read by the iOS app delegate, which keeps the app running in the background while a change is scheduled. */
const keepAliveInBackgroundKey = 'InAppDisplayTest.keepAliveInBackground';
const maxEvents = 100;

function setKeepAliveInBackground(keepAlive: boolean) {
  if (Platform.OS === 'ios') {
    Settings.set({[keepAliveInBackgroundKey]: keepAlive});
  }
}

/**
 * iOS has the internal data in the original payload. The Android plugin doesn't pass it to JS, so there every message counts
 * as an in-app notification.
 */
function isInApp(message: Message): boolean {
  if (Platform.OS === 'android' && message.internalData === undefined) {
    return true;
  }
  const iosInternalData = (message.originalPayload as any)?.internalData;
  const androidInternalData =
    typeof message.internalData === 'string'
      ? safeParse(message.internalData)
      : undefined;
  return !!(iosInternalData?.inAppDetails || androidInternalData?.inAppDetails);
}

function safeParse(json: string): any {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}

export function describeMessage(message: Message): string {
  return `${message.messageId} "${message.body ?? ''}"`;
}

/**
 * Logs what happens around in-app notifications and runs the timed scenarios of the In-App Display test screen.
 * Lives outside the screen, so the scenarios keep running when the screen is closed.
 */
class InAppDisplayMonitor {
  events: InAppDisplayEvent[] = [];
  displayEnabled: boolean | undefined;
  lastInApp: string | undefined;
  lastPush: string | undefined;
  lastPresented: string | undefined;
  scheduledChange: ScheduledChange | undefined;
  /** When set, the display gets disabled this many seconds after the next in-app notification is received. */
  pauseDelayAfterNextInApp: number | undefined;
  locked = false;
  startupSettings: StartupSettings = {startDisabled: false, autoEnableDelay: 0};

  private listeners = new Set<() => void>();
  private scheduledTimer: ReturnType<typeof setTimeout> | undefined;
  private started = false;

  /** Reads the startup settings and initializes the SDK with them. */
  async startMobileMessaging(): Promise<void> {
    this.observe();
    this.startupSettings = await this.loadStartupSettings();
    this.initSDK(false);
  }

  private initSDK(isRestart: boolean) {
    const {startDisabled, autoEnableDelay} = this.startupSettings;
    const configuration: MobileMessagingReactNative.Configuration = {
      ...mobileMessagingConfig,
      fullFeaturedInAppDisplayEnabled: !startDisabled,
    };
    // A changed configuration makes the plugin stop and start the SDK again.
    (configuration as any).inAppDisplayTestRestart =
      this.startupSettings.restartCount ?? 0;
    this.log(
      `${isRestart ? 'Restarting' : 'Starting'} SDK, display ${
        startDisabled ? 'disabled' : 'enabled'
      } at start`,
    );
    mobileMessaging.init(
      configuration,
      () => {
        this.log('SDK started');
        this.refreshDisplayEnabled();
        if (!isRestart && startDisabled && autoEnableDelay > 0) {
          this.scheduleDisplayEnabled(
            true,
            autoEnableDelay,
            'simulated login after start',
          );
        }
      },
      error => this.log('SDK start failed: ' + JSON.stringify(error)),
    );
  }

  private observe() {
    if (this.started) {
      return;
    }
    this.started = true;
    // Event values come as an array of arguments, the message is the first one.
    mobileMessaging.subscribe('messageReceived', (value: any) => {
      const message: Message | undefined = Array.isArray(value)
        ? value[0]
        : value;
      if (message?.messageId) {
        this.handleMessageReceived(message);
      }
    });
    // Taps on in-app buttons and notifications, the Example opens deep links from these.
    ['notificationTapped', 'actionTapped'].forEach(event =>
      mobileMessaging.subscribe(event, (value: any) => {
        const args = Array.isArray(value) ? value : [value];
        const message = Array.isArray(args[0]) ? args[0][0] : args[0];
        this.log(
          `${event} ${message?.messageId ?? '?'} "${message?.body ?? ''}" deeplink: ${
            message?.deeplink || 'none'
          }`,
        );
      }),
    );
    AppState.addEventListener('change', state => {
      if (state === 'active') {
        this.log('App became active');
        this.refreshDisplayEnabled();
      } else if (state === 'background') {
        this.log('App entered background');
      }
    });
    if (Platform.OS === 'ios') {
      this.lastPresented = Settings.get(lastPresentedKey) ?? undefined;
      Settings.watchKeys(lastPresentedKey, () => {
        const value = Settings.get(lastPresentedKey);
        if (value && value !== this.lastPresented) {
          this.lastPresented = value;
          this.log(`About to present ${value}`);
        }
      });
    }
  }

  // MARK: Display permission

  refreshDisplayEnabled(): Promise<void> {
    return new Promise(resolve =>
      mobileMessaging.getFullFeaturedInAppDisplayEnabled(enabled => {
        this.displayEnabled = enabled;
        this.notify();
        resolve();
      }),
    );
  }

  setDisplayEnabled(enabled: boolean, reason: string): Promise<void> {
    // Updated right away, so the switch doesn't jump back while the change is being applied.
    this.displayEnabled = enabled;
    this.log(`Display ${enabled ? 'ENABLED' : 'DISABLED'} (${reason})`);
    return new Promise(resolve =>
      mobileMessaging.setFullFeaturedInAppDisplayEnabled(
        enabled,
        () => this.refreshDisplayEnabled().then(resolve),
        error => {
          this.log('Changing display permission failed: ' + JSON.stringify(error));
          this.refreshDisplayEnabled().then(resolve);
        },
      ),
    );
  }

  /** Changes the permission after a delay. JS timers keep running for a while after the app goes to the background. */
  scheduleDisplayEnabled(enabled: boolean, seconds: number, reason: string) {
    this.cancelScheduledChange(true);
    this.scheduledChange = {
      enabled,
      fireDate: Date.now() + seconds * 1000,
      reason,
    };
    setKeepAliveInBackground(true);
    this.scheduledTimer = setTimeout(() => {
      this.scheduledTimer = undefined;
      this.scheduledChange = undefined;
      setKeepAliveInBackground(false);
      this.setDisplayEnabled(
        enabled,
        `${reason}, app state: ${AppState.currentState}`,
      );
    }, seconds * 1000);
    this.log(
      `Scheduled: display ${enabled ? 'enabled' : 'disabled'} in ${seconds} s`,
    );
  }

  cancelScheduledChange(silently = false) {
    if (!this.scheduledChange) {
      return;
    }
    clearTimeout(this.scheduledTimer);
    this.scheduledTimer = undefined;
    this.scheduledChange = undefined;
    setKeepAliveInBackground(false);
    if (!silently) {
      this.log('Scheduled change cancelled');
    } else {
      this.notify();
    }
  }

  togglePauseAfterNextInApp(delay: number) {
    if (this.pauseDelayAfterNextInApp === delay) {
      this.pauseDelayAfterNextInApp = undefined;
      this.log('Disarmed: pause after the next in-app');
    } else {
      this.pauseDelayAfterNextInApp = delay;
      this.log(`Armed: pause ${delay} s after the next in-app arrives`);
    }
  }

  // MARK: Lock screen

  lock() {
    this.cancelScheduledChange(true);
    // Pause before the lock screen appears, enable again only after it's gone (UI ready).
    this.setDisplayEnabled(false, 'app locked');
    this.locked = true;
    this.notify();
  }

  unlock() {
    this.locked = false;
    this.notify();
  }

  /** Called once the lock screen is gone. */
  lockScreenDismissed() {
    this.setDisplayEnabled(true, 'app unlocked');
  }

  // MARK: SDK

  /** Uses a user JWT when the JWT key is set in utils/JWTUtils.ts, for application profiles that require it. */
  async personalize(
    externalUserId: string,
    onFinished: (result: string) => void,
  ) {
    this.log(`Personalizing as ${externalUserId}...`);
    if (testConfig.keyid && testConfig.secretKeyHex) {
      const jwt = await generateSignedJWT(
        testConfig.keyid,
        testConfig.secretKeyHex,
        testConfig.applicationCode || mobileMessagingConfig.applicationCode,
        externalUserId,
      );
      const jwtError = await new Promise<string | undefined>(resolve =>
        mobileMessaging.setUserDataJwt(
          jwt,
          () => resolve(undefined),
          error => resolve(JSON.stringify(error)),
        ),
      );
      if (jwtError) {
        this.log('Setting user JWT failed: ' + jwtError);
        onFinished('failed: ' + jwtError);
        return;
      }
      setCurrentUserJwt(jwt);
    }
    mobileMessaging.personalize(
      {userIdentity: {externalUserId}, forceDepersonalize: true},
      () => {
        this.log('Personalize finished, status success');
        onFinished('status success');
      },
      error => {
        const result = 'failed: ' + JSON.stringify(error);
        this.log('Personalize finished, ' + result);
        onFinished(result);
      },
    );
  }

  depersonalize(onFinished: (result: string) => void) {
    this.log('Depersonalizing...');
    mobileMessaging.depersonalize(
      () => {
        this.log('Depersonalize finished, status success');
        onFinished('status success');
      },
      error => {
        const result = 'failed: ' + JSON.stringify(error);
        this.log('Depersonalize finished, ' + result);
        onFinished(result);
      },
    );
  }

  async restartSDK() {
    this.cancelScheduledChange(true);
    await this.updateStartupSettings({
      restartCount: (this.startupSettings.restartCount ?? 0) + 1,
    });
    this.initSDK(true);
  }

  restartSDKLater(seconds: number) {
    this.log(`SDK restart in ${seconds} s`);
    setTimeout(() => this.restartSDK(), seconds * 1000);
  }

  // MARK: Startup settings

  private async loadStartupSettings(): Promise<StartupSettings> {
    try {
      const stored = await AsyncStorage.getItem(startupSettingsKey);
      return {...this.startupSettings, ...(stored ? JSON.parse(stored) : {})};
    } catch {
      return this.startupSettings;
    }
  }

  async updateStartupSettings(settings: Partial<StartupSettings>) {
    this.startupSettings = {...this.startupSettings, ...settings};
    this.notify();
    await AsyncStorage.setItem(
      startupSettingsKey,
      JSON.stringify(this.startupSettings),
    );
  }

  // MARK: Messages

  private handleMessageReceived(message: Message) {
    const inApp = isInApp(message);
    const description = describeMessage(message);
    this.log(`Received ${inApp ? 'in-app' : 'push'} ${description}`);
    if (!inApp) {
      this.lastPush = description;
      this.notify();
      return;
    }
    this.lastInApp = description;
    const delay = this.pauseDelayAfterNextInApp;
    if (delay === undefined) {
      this.notify();
      return;
    }
    this.pauseDelayAfterNextInApp = undefined;
    if (delay === 0) {
      // Right away: the in-app is queued or starts loading at this point, nothing is visible yet.
      this.setDisplayEnabled(
        false,
        `right after receiving ${message.messageId.slice(0, 8)}, while it's queued/loading`,
      );
    } else {
      setTimeout(
        () =>
          this.setDisplayEnabled(
            false,
            `${delay} s after receiving ${message.messageId.slice(0, 8)}`,
          ),
        delay * 1000,
      );
    }
  }

  // MARK: Log

  log(text: string) {
    this.events = [{date: new Date(), text}, ...this.events].slice(
      0,
      maxEvents,
    );
    console.log('[InAppDisplayTest] ' + text);
    this.notify();
  }

  clearLog() {
    this.events = [];
    this.notify();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach(listener => listener());
  }
}

const inAppDisplayMonitor = new InAppDisplayMonitor();
export default inAppDisplayMonitor;
