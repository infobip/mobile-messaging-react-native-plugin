// Copyright (c) 2016-2026 Infobip Limited
// Licensed under the Apache License, Version 2.0

jest.mock('react-native', () => ({
  Platform: {OS: 'android'},
  NativeEventEmitter: jest.fn(),
}));

jest.mock('../src/specs/NativeMobileMessaging', () => ({
  __esModule: true,
  default: {
    init: jest.fn(),
    setFullFeaturedInAppDisplayEnabled: jest.fn((enabled, onSuccess) => onSuccess()),
    getFullFeaturedInAppDisplayEnabled: jest.fn(onResult => onResult(false)),
  },
}));
jest.mock('../src/specs/NativeRNMMChat', () => ({
  __esModule: true,
  default: {},
}));
jest.mock('../src/specs/NativeRNMMWebRTCUI', () => ({
  __esModule: true,
  default: {},
}));
jest.mock('../src/components/ChatView', () => ({
  __esModule: true,
  default: jest.fn(),
}));

import {Platform} from 'react-native';
import {mobileMessaging} from '../src';
import nativeMobileMessaging from '../src/specs/NativeMobileMessaging';

beforeEach(() => jest.clearAllMocks());

// The mocked bridge verifies what JS sends; the native behavior is covered by the native SDKs.
describe.each(['android', 'ios'])('In-App messages display on %s', os => {
  beforeEach(() => {
    Platform.OS = os;
  });

  test('setFullFeaturedInAppDisplayEnabled forwards the value and calls onSuccess', () => {
    const onSuccess = jest.fn();
    const onError = jest.fn();

    mobileMessaging.setFullFeaturedInAppDisplayEnabled(false, onSuccess, onError);
    mobileMessaging.setFullFeaturedInAppDisplayEnabled(true, onSuccess, onError);

    expect(nativeMobileMessaging.setFullFeaturedInAppDisplayEnabled.mock.calls.map(call => call[0])).toStrictEqual([false, true]);
    expect(onSuccess).toHaveBeenCalledTimes(2);
    expect(onError).not.toHaveBeenCalled();
  });

  test('callbacks are optional', () => {
    expect(() => mobileMessaging.setFullFeaturedInAppDisplayEnabled(true)).not.toThrow();
  });

  test('setFullFeaturedInAppDisplayEnabled reports a non-boolean value through onError without calling native', () => {
    const onError = jest.fn();

    mobileMessaging.setFullFeaturedInAppDisplayEnabled('false', () => {}, onError);

    expect(onError).toHaveBeenCalledWith({code: 'INVALID_ARGUMENT', description: 'enabled must be a boolean'});
    expect(nativeMobileMessaging.setFullFeaturedInAppDisplayEnabled).not.toHaveBeenCalled();
  });

  test('getFullFeaturedInAppDisplayEnabled returns the native value', () => {
    const onResult = jest.fn();

    mobileMessaging.getFullFeaturedInAppDisplayEnabled(onResult);

    expect(onResult).toHaveBeenCalledWith(false);
  });

  test('a native error reaches onError', () => {
    nativeMobileMessaging.setFullFeaturedInAppDisplayEnabled.mockImplementationOnce((enabled, onSuccess, onError) =>
      onError({code: 'NOT_INITIALIZED', description: 'Initialize MobileMessaging first'}),
    );
    const onSuccess = jest.fn();
    const onError = jest.fn();

    mobileMessaging.setFullFeaturedInAppDisplayEnabled(true, onSuccess, onError);

    expect(onError).toHaveBeenCalledWith({code: 'NOT_INITIALIZED', description: 'Initialize MobileMessaging first'});
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

describe('init forwards fullFeaturedInAppDisplayEnabled', () => {
  test.each([
    ['false', false],
    ['true', true],
  ])('%s', (_name, value) => {
    mobileMessaging.init({applicationCode: 'test-code', fullFeaturedInAppDisplayEnabled: value});

    expect(nativeMobileMessaging.init).toHaveBeenCalledTimes(1);
    expect(nativeMobileMessaging.init.mock.calls[0][0].fullFeaturedInAppDisplayEnabled).toBe(value);
  });

  test('omitted, the native SDKs default to true', () => {
    mobileMessaging.init({applicationCode: 'test-code'});

    expect(nativeMobileMessaging.init).toHaveBeenCalledTimes(1);
    expect(nativeMobileMessaging.init.mock.calls[0][0]).not.toHaveProperty('fullFeaturedInAppDisplayEnabled');
  });

  test('rejects a non-boolean value', () => {
    const onError = jest.fn();
    jest.spyOn(console, 'error').mockImplementation(() => {});

    mobileMessaging.init({applicationCode: 'test-code', fullFeaturedInAppDisplayEnabled: 'no'}, () => {}, onError);

    expect(onError).toHaveBeenCalledWith('fullFeaturedInAppDisplayEnabled must be a boolean');
    expect(nativeMobileMessaging.init).not.toHaveBeenCalled();
    console.error.mockRestore();
  });
});
