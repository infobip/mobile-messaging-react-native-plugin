//
//  RNMMChatViewNativeComponent.ts
//  MobileMessagingReactNative
//
//  Copyright (c) 2016-2025 Infobip Limited
//  Licensed under the Apache License, Version 2.0
//

/**
 * RNMMChatView
 *
 * React Native Fabric (Codegen) native component declaration for the Infobip ChatView.
 */
import * as React from 'react';
import type {HostComponent, ViewProps} from 'react-native';
import codegenNativeComponent from 'react-native/Libraries/Utilities/codegenNativeComponent';
import codegenNativeCommands from 'react-native/Libraries/Utilities/codegenNativeCommands';

export interface NativeProps extends ViewProps {
  sendButtonColor?: string;
}

interface NativeCommands {
    add: (viewRef: React.ElementRef<HostComponent<NativeProps>>) => void;
    remove: (viewRef: React.ElementRef<HostComponent<NativeProps>>) => void;
    setExceptionHandler: (viewRef: React.ElementRef<HostComponent<NativeProps>>, isHandlerPresent: boolean) => void;
    setUIMode: (viewRef: React.ElementRef<HostComponent<NativeProps>>, mode: string) => void;
    showThreadsList: (viewRef: React.ElementRef<HostComponent<NativeProps>>) => void;
}

export const Commands: NativeCommands = codegenNativeCommands<NativeCommands>({
    supportedCommands: ['add', 'remove', 'setExceptionHandler', 'showThreadsList', 'setUIMode'],
});

export default codegenNativeComponent<NativeProps>(
  'RNMMChatView',
) as HostComponent<NativeProps>;
