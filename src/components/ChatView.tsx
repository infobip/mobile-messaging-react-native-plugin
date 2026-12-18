//
//  ChatView.tsx
//  MobileMessagingReactNative
//
//  Copyright (c) 2016-2025 Infobip Limited
//  Licensed under the Apache License, Version 2.0
//

/**
 * ChatView
 *
 * Custom high-level React wrapper around the native Fabric component RNMMChatView.
 * Handles platform specific behavior differences.
 *
 * Usage:
 *  const chatRef = useRef<ChatViewHandle>(null);
 *  <ChatView ref={chatRef} style={{ flex: 1 }} />;
 *  chatRef.current?.showThreadsList();
 */
import {
  type ElementRef,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef
} from 'react';
import { Platform, NativeEventEmitter, NativeModules, UIManager, findNodeHandle } from 'react-native';
import RNMMChatView, { NativeProps as RNMMChatViewProps, Commands as RNMMChatViewCommands } from '../specs/RNMMChatViewNativeComponent';
import { MobileMessagingReactNative, mobileMessaging } from '../index';

type ChatException = MobileMessagingReactNative.ChatException;
type ChatUIMode = MobileMessagingReactNative.ChatUIMode;

export interface ChatViewHandle {
  /**
   * Navigates to THREAD_LIST view in multithread widget.
   * @name showThreadsList
   */
  showThreadsList(): void;

  /**
   * Sets the color mode of the chat at runtime.
   * On iOS this applies to the whole chat (same as `mobileMessaging.setUIMode`); on Android it applies to this attached view.
   * @param mode Follow the system appearance ('auto') or force 'light' or 'dark'.
   */
  setUIMode(mode: ChatUIMode): void;

  /**
   * Sets the chat exception handler in case you want to intercept and
   * display the errors coming from the chat on your own (instead of relying on the prebuild error banners).
   *
   * The `exceptionHandler` is a function that receives the exception. Passing `null` will remove the previously set handler.
   *
   * ```ts
   * chatViewRef.current?.setChatExceptionHandler((exception) => {
   *   console.log("ChatView exception occurred:", exception);
   * });
   * ```
   *
   * @param exceptionHandler A function that receives an ChatException when it happens. Passing `null` will remove the previously set handler.
   * @param onError Optional error handler for catching exceptions thrown when listening for exceptions.
   */
  setExceptionHandler(exceptionHandler: ((exception: ChatException) => void) | null, onError?: (error: Error) => void): void;

}

export interface ChatViewProps extends RNMMChatViewProps {
  /**
   * iOS only. Called whenever it changes whether Back should navigate inside the embedded chat
   * (true while a thread of a multithread widget is shown, false otherwise).
   * Use it to route the host's Back action to showThreadsList() while chat can go back.
   * Let other navigation actions proceed normally.
   */
  onBackHandlingChange?: (chatCanGoBack: boolean) => void;
}

// Chat view states (from inAppChat.viewStateChanged) in which Back navigates inside the chat.
const CHAT_STATES_HANDLING_BACK = ['LOADING_THREAD', 'THREAD', 'CLOSED_THREAD'];

const ChatView = forwardRef<ChatViewHandle, ChatViewProps>(({ sendButtonColor, style, onBackHandlingChange }, ref) => {
  const RNMMChatRef = useRef<ElementRef<typeof RNMMChatView>>(null);
  const onBackHandlingChangeRef = useRef(onBackHandlingChange);
  const observesBackHandling = onBackHandlingChange != null;
  const CHAT_EVENT_EXCEPTION_RECEIVED = "inAppChat.internal.exceptionReceived";
  let eventEmitter = new NativeEventEmitter(NativeModules.ReactNativeMobileMessaging);
  const isFabric = (global as any).nativeFabricUIManager != null;


  function isChatException(obj: any): obj is ChatException {
    return (
      typeof obj === 'object' &&
      (typeof obj.code === 'number' || obj.code === undefined) &&
      (typeof obj.name === 'string' || obj.name === undefined) &&
      (typeof obj.message === 'string' || obj.message === undefined) &&
      (typeof obj.origin === 'string' || obj.origin === undefined) &&
      (typeof obj.platform === 'string' || obj.platform === undefined)
    );
  }

  function dispatchCommand(
    viewRef: ElementRef<typeof RNMMChatView> | null,
    command: 'add' | 'remove' | 'showThreadsList' | 'setExceptionHandler' | 'setUIMode',
    params: any[] = [],
  ) {
    if (!viewRef) return;

    if (isFabric) {
      // New architecture (Fabric) – use codegen commands
      switch (command) {
        case 'add': RNMMChatViewCommands.add(viewRef); return;
        case 'remove': RNMMChatViewCommands.remove(viewRef); return;
        case 'showThreadsList': RNMMChatViewCommands.showThreadsList(viewRef); return;
        case 'setUIMode': RNMMChatViewCommands.setUIMode(viewRef, params[0]); return;
        case 'setExceptionHandler': RNMMChatViewCommands.setExceptionHandler(viewRef, params[0]); return;
      }
      return;
    }

    // Old architecture – use UIManager
    const handle = findNodeHandle(viewRef);
    if (!handle) return;
    const config = UIManager.getViewManagerConfig('RNMMChatView') as {
      Commands?: Partial<Record<typeof command, number>>;
    } | null;
    const id = config?.Commands?.[command];
    if (id == null) {
      console.warn(`[ChatView] Legacy command id not found for ${command}`);
      return;
    }
    UIManager.dispatchViewManagerCommand(handle, id, params);
  }

  useImperativeHandle(ref, () => ({

    showThreadsList() {
      if (Platform.OS === "ios") {
        mobileMessaging.showThreadsList();
        return;
      }
      // Nothing to do if there is no chatView reference.
      let chatViewRef = RNMMChatRef.current;
      if (!chatViewRef) return;
      dispatchCommand(chatViewRef, 'showThreadsList');
    },

    setUIMode(mode: ChatUIMode) {
      if (!['auto', 'light', 'dark'].includes(mode)) {
        throw new TypeError('Chat UI mode must be auto, light, or dark');
      }
      if (Platform.OS === 'ios') {
        mobileMessaging.setUIMode(mode);
        return;
      }
      dispatchCommand(RNMMChatRef.current, 'setUIMode', [mode]);
    },

    setExceptionHandler(
      exceptionHandler: ((exception: ChatException) => void) | null,
      onError?: (error: Error) => void
    ) {
      // Not needed for iOS.
      if (Platform.OS === "ios") {
        mobileMessaging.setChatExceptionHandler(
          (exception) => console.log('[ChatView] Exception received: ' + JSON.stringify(exception)),
          (error) => console.log('[ChatView] Exception handler error: ' + error)
        );
        return;
      }

      // Nothing to do if there is no chatView reference.
      let chatViewRef = RNMMChatRef.current;
      if (!chatViewRef) return;

      eventEmitter.removeAllListeners(CHAT_EVENT_EXCEPTION_RECEIVED);
      let isHandlerPresent = typeof exceptionHandler === 'function';
      if (isHandlerPresent) {
        const handleError = (e: unknown) => {
          if (onError) {
            if (e instanceof Error) {
              onError(e);
            } else {
              onError(new Error(String(e)));
            }
          } else {
            console.error('[ChatView] Could not handle chat exception:', e);
          }
        };

        eventEmitter.addListener(CHAT_EVENT_EXCEPTION_RECEIVED, (chatException) => {
          try {
            if (exceptionHandler && isChatException(chatException)) {
              exceptionHandler(chatException);
            } else {
              console.error('[ChatView] Received chat exception is not valid:', chatException);
            }
          } catch (e) {
            handleError(e);
          }
        });
      }
      dispatchCommand(chatViewRef, 'setExceptionHandler', [isHandlerPresent]);
    }

  }));

  useLayoutEffect(() => {
    onBackHandlingChangeRef.current = onBackHandlingChange;
  }, [onBackHandlingChange]);

  useEffect(() => {
    // iOS only: Android ChatView handles Back natively.
    if (Platform.OS !== 'ios' || !observesBackHandling) return;

    let chatCanGoBack = false;
    const subscription = mobileMessaging.subscribe('inAppChat.viewStateChanged', (value: unknown) => {
      if (value == null) return;
      const viewState = String(value).split(',').pop()?.trim() ?? '';
      const canGoBack = CHAT_STATES_HANDLING_BACK.includes(viewState);
      if (canGoBack === chatCanGoBack) return;
      chatCanGoBack = canGoBack;
      onBackHandlingChangeRef.current?.(canGoBack);
    });
    return () => {
      mobileMessaging.unsubscribe(subscription);
      // The chat is gone, so it can no longer handle Back.
      if (chatCanGoBack) onBackHandlingChangeRef.current?.(false);
    };
  }, [observesBackHandling]);

  useLayoutEffect(() => {
    // Not needed for iOS.
    if (Platform.OS === "ios") return;

    // Nothing to do if there is no chatView reference.
    const chatViewRef = RNMMChatRef.current;
    if (!chatViewRef) return;

    // Fix for android, sometimes it can't get parent view, which is needed
    // for proper relayout.
    setTimeout(() => {
      console.log(`[ChatView] Add command called`);
      dispatchCommand(chatViewRef, 'add');
    }, 100);

    return () => {
      console.log(`[ChatView] Remove command called`);
      eventEmitter.removeAllListeners(CHAT_EVENT_EXCEPTION_RECEIVED);
      dispatchCommand(chatViewRef, 'remove');
    };
  }, []);

  return (
    <RNMMChatView
      ref={RNMMChatRef}
      style={style}
      sendButtonColor={sendButtonColor}
    />
  );
}
);

export default ChatView;
