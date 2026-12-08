# Example app

This app demonstrates the plugin against React Native 0.87.1 and links the local workspace package via `file:../`. It requires node 22.13.0 or higher.

The SwiftPM integration requires React Native 0.87.0 or newer. For the previous plugin 15.x CocoaPods setup, see the [15.4.0 Example README](https://github.com/infobip/mobile-messaging-react-native-plugin/blob/15.4.0/Example/README.md).

## Setup

From this folder, install dependencies:

```bash
npm install
```

## Android setup

From `Example/android/`, run:

```bash
./gradlew assembleDebug
```

## Run the app

To start Metro and launch the app on Android, run:

```bash
npm run android
```

## iOS setup

The Example uses Swift Package Manager. `npm install` applies the Swift package manifests in `patches/` for native dependencies that don't ship their own.

From `Example/`, regenerate the React Native Swift package integration after installing or changing dependencies:

```bash
npx react-native spm --yes
```

Open `ios/Example.xcodeproj` in Xcode (not the legacy CocoaPods workspace), select the **Example** scheme, and run on a simulator or device. To run the Debug build, start Metro from `Example/` with `npm start`. Configure signing for both the app and the notification extension when running on a device.

The app links `MobileMessaging` and the Notification Service Extension links `MobileMessagingNotificationExtension` from the same native SDK package used by the plugin.

WebRTCUI is enabled in the Example's `package.json` under `infobipMobileMessaging.webRTCUI`. If you toggle it, refresh the Swift package integration and reset Xcode's package caches if the old dependency graph is reused.

**Current CLI limitation:** React Native 0.87.1 with Community CLI 20.2.0 still uses the Podfile and podspec for iOS discovery. Leave those files in place on this branch until a clean CocoaPods-free autolinking run succeeds. The Xcode SwiftPM build itself does not run `pod install`.
