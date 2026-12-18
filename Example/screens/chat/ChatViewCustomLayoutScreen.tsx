//
//  ChatViewCustomLayoutScreen.tsx
//  MobileMessagingReactNative
//
//  Copyright (c) 2016-2025 Infobip Limited
//  Licensed under the Apache License, Version 2.0
//

/*
 * Example of In-app ChatView as React Component presented with custom UI components.
 */

import React, {useRef, useState} from 'react';
import {usePreventRemove} from '@react-navigation/native';
import {ChatView} from 'infobip-mobile-messaging-react-native-plugin';
import type {ChatViewHandle} from 'infobip-mobile-messaging-react-native-plugin';
import {Text, KeyboardAvoidingView, Platform, StyleSheet} from 'react-native';
import Colors from '../../constants/Colors';
import type {ScreenProps} from '../../constants/RootStackParamList';

const ChatViewCustomLayoutScreen: React.FC<
  ScreenProps<'ChatViewCustomLayoutScreen'>
> = ({navigation}) => {
  const chatViewRef = useRef<ChatViewHandle>(null);
  const [chatCanGoBack, setChatCanGoBack] = useState(false);

  usePreventRemove(Platform.OS === 'ios' && chatCanGoBack, ({data: {action}}) => {
    const {type, payload} = action;
    const isSinglePop =
      type === 'POP' &&
      payload != null &&
      'count' in payload &&
      payload.count === 1;
    const chatView = chatViewRef.current;

    if (
      chatView &&
      navigation.isFocused() &&
      (type === 'GO_BACK' || isSinglePop)
    ) {
      chatView.showThreadsList();
      return;
    }
    navigation.dispatch(action);
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}>
      <Text style={styles.caption}>Your own views above the chat</Text>
      <ChatView
        ref={chatViewRef}
        style={styles.chat}
        sendButtonColor={Colors.accent}
        onBackHandlingChange={setChatCanGoBack}
      />
      <Text style={styles.caption}>Your own views below the chat</Text>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  chat: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  caption: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});

export default ChatViewCustomLayoutScreen;
