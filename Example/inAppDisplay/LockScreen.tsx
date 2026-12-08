//
//  LockScreen.tsx
//  MobileMessagingReactNative
//
//  Copyright (c) 2016-2026 Infobip Limited
//  Licensed under the Apache License, Version 2.0
//

import React, {useEffect, useReducer, useRef} from 'react';
import {Modal, Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import Colors from '../constants/Colors';
import monitor from './InAppDisplayMonitor';

/** Simulates an app lock screen. The display is paused while it's visible and enabled once it's dismissed. */
const LockScreen: React.FC = () => {
  const [, refresh] = useReducer((x: number) => x + 1, 0);
  const wasLocked = useRef(false);

  useEffect(() => monitor.subscribe(refresh), []);

  useEffect(() => {
    // Android has no onDismiss, the modal is gone once it isn't rendered as visible anymore.
    if (Platform.OS === 'android' && wasLocked.current && !monitor.locked) {
      monitor.lockScreenDismissed();
    }
    wasLocked.current = monitor.locked;
  });

  return (
    <Modal
      visible={monitor.locked}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={() => {}}
      onDismiss={() => monitor.lockScreenDismissed()}>
      <View style={styles.container}>
        <Text style={styles.icon}>🔒</Text>
        <Text style={styles.text}>
          {'App locked\nIn-app display is paused.\nSend some in-apps, then unlock.'}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Unlock"
          onPress={() => monitor.unlock()}
          style={styles.button}>
          <Text style={styles.buttonText}>Unlock</Text>
        </Pressable>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    padding: 24,
    backgroundColor: Colors.primary,
  },
  icon: {fontSize: 56},
  text: {
    color: Colors.textInverse,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  button: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    paddingHorizontal: 32,
    paddingVertical: 12,
  },
  buttonText: {color: Colors.primary, fontSize: 16, fontWeight: '600'},
});

export default LockScreen;
