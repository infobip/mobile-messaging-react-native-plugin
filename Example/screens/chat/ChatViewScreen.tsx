//
//  ChatViewScreen.tsx
//  MobileMessagingReactNative
//
//  Copyright (c) 2016-2025 Infobip Limited
//  Licensed under the Apache License, Version 2.0
//

/*
 * Example of In-app ChatView as React Component in full screen mode.
 */

import React, {useRef, useState} from 'react';
import {usePreventRemove} from '@react-navigation/native';
import {StyleSheet, View} from 'react-native';
import {ChatView} from 'infobip-mobile-messaging-react-native-plugin';
import type {ChatViewHandle} from 'infobip-mobile-messaging-react-native-plugin';
import Button from '../../components/Button';
import type {ScreenProps} from '../../constants/RootStackParamList';

const ChatViewScreen: React.FC<ScreenProps<'ChatViewScreen'>> = ({
  navigation,
}) => {
  const chatViewRef = useRef<ChatViewHandle>(null);
  // iOS only: true while a multithread chat shows a thread, so Back should return to the thread list.
  const [chatCanGoBack, setChatCanGoBack] = useState(false);

  usePreventRemove(chatCanGoBack, ({data: {action}}) => {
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
    <View style={styles.container}>
      <View style={styles.modeButtons}>
        <Button
          variant="secondary"
          title="Auto"
          onPress={() => chatViewRef.current?.setUIMode('auto')}
        />
        <Button
          variant="secondary"
          title="Light"
          onPress={() => chatViewRef.current?.setUIMode('light')}
        />
        <Button
          variant="secondary"
          title="Dark"
          onPress={() => chatViewRef.current?.setUIMode('dark')}
        />
      </View>
      <ChatView
        ref={chatViewRef}
        style={styles.container}
        sendButtonColor="#8f3502"
        onBackHandlingChange={setChatCanGoBack}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1},
  modeButtons: {flexDirection: 'row', justifyContent: 'space-evenly'},
});

export default ChatViewScreen;
