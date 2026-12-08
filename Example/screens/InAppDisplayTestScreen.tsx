//
//  InAppDisplayTestScreen.tsx
//  MobileMessagingReactNative
//
//  Copyright (c) 2016-2026 Infobip Limited
//  Licensed under the Apache License, Version 2.0
//

import React, {useEffect, useReducer} from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import Colors from '../constants/Colors';
import monitor, {
  autoEnableDelayOptions,
} from '../inAppDisplay/InAppDisplayMonitor';

interface Scenario {
  title: string;
  subtitle: string;
  run: () => void;
  armedDelay?: number;
}

export const scenarios: Scenario[] = [
  {
    title: 'Pause now, resume in 30 s',
    subtitle:
      'Send A, B, C within 30 s. Expected: nothing shows, then only C (if not expired).',
    run: () => {
      monitor.setDisplayEnabled(false, 'Pause now, resume in 30 s');
      monitor.scheduleDisplayEnabled(true, 30, '30 s timer');
    },
  },
  {
    title: 'Pause now, resume in 15 s (go to background)',
    subtitle:
      'Send an in-app, background the app before the timer fires. Expected: it shows only once you come back.',
    run: () => {
      monitor.setDisplayEnabled(false, 'Pause now, resume in 15 s');
      monitor.scheduleDisplayEnabled(true, 15, '15 s timer');
    },
  },
  {
    title: 'Pause as soon as next in-app arrives',
    subtitle:
      "Send an in-app. Expected: it doesn't appear. Enabling the display shows it.",
    run: () => monitor.togglePauseAfterNextInApp(0),
    armedDelay: 0,
  },
  {
    title: 'Pause 5 s after next in-app arrives',
    subtitle:
      "Send an in-app, don't close it. Expected: it stays visible after the display gets paused.",
    run: () => monitor.togglePauseAfterNextInApp(5),
    armedDelay: 5,
  },
  {
    title: 'Lock app (paused until unlocked)',
    subtitle:
      'Send in-apps while locked. Expected: the latest one shows after unlocking.',
    run: () => monitor.lock(),
  },
  {
    title: 'Personalize as test user',
    subtitle:
      'Personalizes with external user ID mm8186-rn-test, for the personalized depersonalize scenario.',
    run: () =>
      monitor.personalize('mm8186-rn-test', result =>
        Alert.alert('Personalize finished', result),
      ),
  },
  {
    title: 'Depersonalize now',
    subtitle:
      'Works for anonymous and personalized users. Expected: pending in-app is dropped, display permission stays as it is.',
    run: () =>
      monitor.depersonalize(result =>
        Alert.alert('Depersonalize finished', result),
      ),
  },
  {
    title: 'Restart SDK (stop + start)',
    subtitle:
      'Expected: display goes back to the startup value, pending in-app is dropped.',
    run: () => monitor.restartSDK(),
  },
  {
    title: 'Restart SDK in 10 s',
    subtitle:
      'Send an in-app and keep it open. Expected: no crash, the in-app can still be closed, new in-apps work.',
    run: () => monitor.restartSDKLater(10),
  },
];

function formatTime(date: Date): string {
  return date.toTimeString().slice(0, 8);
}

const StatusRow: React.FC<{
  id: string;
  title: string;
  value: string;
  onPress?: () => void;
  accessory?: React.ReactNode;
}> = ({id, title, value, onPress, accessory}) => (
  // Not grouped for accessibility, so UI tests can read the value and reach the switch.
  <Pressable
    accessible={false}
    onPress={onPress}
    disabled={!onPress}
    style={styles.row}>
    <View style={styles.rowTexts}>
      <Text style={styles.rowTitle}>{title}</Text>
      <Text testID={id} style={styles.rowSubtitle}>
        {value}
      </Text>
    </View>
    {accessory}
  </Pressable>
);

const Section: React.FC<{
  title: string;
  footer?: string;
  children: React.ReactNode;
}> = ({title, footer, children}) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.list}>{children}</View>
    {footer ? <Text style={styles.sectionFooter}>{footer}</Text> : null}
  </View>
);

/**
 * Scenarios for testing `fullFeaturedInAppDisplayEnabled` and `setFullFeaturedInAppDisplayEnabled`.
 * Send in-app notifications while running them and watch the event log.
 */
const InAppDisplayTestScreen: React.FC = () => {
  const [, refresh] = useReducer((x: number) => x + 1, 0);

  useEffect(() => {
    const unsubscribe = monitor.subscribe(refresh);
    monitor.refreshDisplayEnabled();
    // Refreshes the countdown of the scheduled change.
    const timer = setInterval(() => {
      if (monitor.scheduledChange) {
        refresh();
      }
    }, 1000);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, []);

  const scheduled = monitor.scheduledChange;
  const scheduledText = scheduled
    ? `${scheduled.enabled ? 'Enable' : 'Disable'} in ${Math.max(
        0,
        Math.round((scheduled.fireDate - Date.now()) / 1000),
      )} s. Tap to cancel.`
    : 'None';
  const {startDisabled, autoEnableDelay} = monitor.startupSettings;

  return (
    <ScrollView
      testID="inAppDisplay.scroll"
      style={styles.scroll}
      contentContainerStyle={styles.content}>
      <Section
        title="Status"
        footer="Display is enabled by default. Native in-apps and mirror push notifications are never affected.">
        <StatusRow
          id="status.display"
          title="In-app display"
          value={
            monitor.displayEnabled === undefined
              ? 'Unknown'
              : monitor.displayEnabled
              ? 'Enabled'
              : 'Disabled (paused)'
          }
          accessory={
            <Switch
              testID="status.displaySwitch"
              accessibilityLabel="In-app display"
              value={monitor.displayEnabled === true}
              onValueChange={value => {
                monitor.cancelScheduledChange(true);
                monitor.setDisplayEnabled(value, 'switch');
              }}
            />
          }
        />
        <StatusRow
          id="status.scheduled"
          title="Scheduled change"
          value={scheduledText}
          onPress={scheduled ? () => monitor.cancelScheduledChange() : undefined}
        />
        <StatusRow
          id="status.lastInApp"
          title="Last received in-app"
          value={monitor.lastInApp ?? 'None since app launch'}
        />
        <StatusRow
          id="status.lastPresented"
          title="Last presented in-app (popup/fullscreen)"
          value={monitor.lastPresented ?? 'None since app launch'}
        />
        <StatusRow
          id="status.lastPush"
          title="Last received push (mirror and others)"
          value={monitor.lastPush ?? 'None since app launch'}
        />
      </Section>

      <Section title="Runtime scenarios">
        {scenarios.map(scenario => {
          const armed =
            scenario.armedDelay !== undefined &&
            monitor.pauseDelayAfterNextInApp === scenario.armedDelay;
          return (
            <Pressable
              key={scenario.title}
              accessibilityRole="button"
              accessibilityLabel={scenario.title}
              onPress={scenario.run}
              style={({pressed}) => [styles.row, pressed && styles.rowPressed]}>
              <View style={styles.rowTexts}>
                <Text style={[styles.rowTitle, styles.action]}>
                  {scenario.title}
                </Text>
                <Text style={styles.rowSubtitle}>
                  {armed
                    ? 'Armed: waiting for the next in-app. Tap to disarm.'
                    : scenario.subtitle}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </Section>

      <Section
        title="Startup (kill and relaunch the app to apply)"
        footer="With display disabled at start, in-apps received before it gets enabled aren't shown. Only the latest of them shows once the display is enabled, if it hasn't expired.">
        <StatusRow
          id="startup.disabled"
          title="Start with display disabled"
          value="fullFeaturedInAppDisplayEnabled: false"
          accessory={
            <Switch
              testID="startup.disabledSwitch"
              accessibilityLabel="Start with display disabled"
              value={startDisabled}
              onValueChange={value =>
                monitor.updateStartupSettings({startDisabled: value})
              }
            />
          }
        />
        <StatusRow
          id="startup.autoEnable"
          title="Enable after start (simulated login)"
          value={
            autoEnableDelay === 0
              ? 'Off. Tap to change.'
              : `${autoEnableDelay} s after SDK start. Tap to change.`
          }
          onPress={() => {
            const index = autoEnableDelayOptions.indexOf(autoEnableDelay);
            monitor.updateStartupSettings({
              autoEnableDelay:
                autoEnableDelayOptions[
                  (index + 1) % autoEnableDelayOptions.length
                ],
            });
          }}
        />
      </Section>

      <Section title="Event log">
        <Pressable
          accessibilityRole="button"
          onPress={() => monitor.clearLog()}
          style={styles.row}>
          <Text style={[styles.rowTitle, styles.destructive]}>Clear log</Text>
        </Pressable>
        {monitor.events.map((event, index) => (
          <View key={index} style={styles.row}>
            <View style={styles.rowTexts}>
              <Text style={styles.logText}>{event.text}</Text>
              <Text style={styles.rowSubtitle}>{formatTime(event.date)}</Text>
            </View>
          </View>
        ))}
      </Section>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1, backgroundColor: Colors.background},
  content: {padding: 16, gap: 16},
  section: {gap: 8},
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginLeft: 4,
  },
  sectionFooter: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginHorizontal: 4,
  },
  list: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  rowPressed: {backgroundColor: Colors.surfaceMuted},
  rowTexts: {flex: 1, gap: 2},
  rowTitle: {fontSize: 16, color: Colors.textPrimary},
  rowSubtitle: {fontSize: 13, color: Colors.textSecondary},
  action: {color: Colors.primary, fontWeight: '500'},
  destructive: {color: Colors.danger},
  logText: {fontSize: 13, color: Colors.textPrimary},
});

export default InAppDisplayTestScreen;
