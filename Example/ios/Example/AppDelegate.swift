//
//  AppDelegate.swift
//  MobileMessagingReactNative
//
//  Copyright (c) 2016-2025 Infobip Limited
//  Licensed under the Apache License, Version 2.0
//

import UIKit
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider
import MobileMessaging

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
  var window: UIWindow?


  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    MobileMessagingPluginApplicationDelegate.install();

    // Set the message handling delegate to display notifications in foreground
    MyMessageHandlingDelegate.install()

    return true
  }
  
  // MARK: UISceneSession Lifecycle

  func application(_ application: UIApplication, configurationForConnecting connectingSceneSession: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
      // Called when a new scene session is being created.
      // Use this method to select a configuration to create the new scene with.
      return UISceneConfiguration(name: "Default Configuration", sessionRole: connectingSceneSession.role)
  }

  func application(_ application: UIApplication, didDiscardSceneSessions sceneSessions: Set<UISceneSession>) {
      // Called when the user discards a scene session.
      // If any sessions were discarded while the application was not running, this will be called shortly after application:didFinishLaunchingWithOptions.
      // Use this method to release any resources that were specific to the discarded scenes, as they will not return.
  }
}

class MyMessageHandlingDelegate: NSObject, MMMessageHandlingDelegate {
    static let shared = MyMessageHandlingDelegate()
    /// Read by the In-App Display screen through the React Native Settings API.
    static let lastPresentedKey = "InAppDisplayTest.lastPresented"
    /// Set by the In-App Display screen while a timed change is scheduled, so it can fire in the background.
    static let keepAliveInBackgroundKey = "InAppDisplayTest.keepAliveInBackground"
    private static var backgroundTask: UIBackgroundTaskIdentifier = .invalid

    /// Stopping the SDK clears the delegate, so it's set again whenever the SDK may have been restarted.
    static func install() {
        MobileMessaging.messageHandlingDelegate = shared
        for name in [UserDefaults.didChangeNotification, UIApplication.didBecomeActiveNotification] {
            NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { _ in
                if MobileMessaging.messageHandlingDelegate == nil {
                    MobileMessaging.messageHandlingDelegate = shared
                }
            }
        }
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { _ in
            guard UserDefaults.standard.bool(forKey: keepAliveInBackgroundKey), backgroundTask == .invalid else { return }
            backgroundTask = UIApplication.shared.beginBackgroundTask(withName: "InAppDisplayScheduledChange") { endBackgroundTask() }
        }
        NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in
            endBackgroundTask()
        }
    }

    private static func endBackgroundTask() {
        guard backgroundTask != .invalid else { return }
        UIApplication.shared.endBackgroundTask(backgroundTask)
        backgroundTask = .invalid
    }

    func willPresentInForeground(message: MM_MTMessage?, notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        // Same as the SDK default: no system banner for In-App messages and modal mirror push notifications.
        let isInApp = message?.internalData?["inAppDetails"] != nil
        if isInApp || message?.inAppStyle == .Modal {
            completionHandler([])
        } else {
            completionHandler([.banner, .sound, .badge])
        }
    }

    func inAppPresentingViewController(for message: MM_MTMessage) -> UIViewController? {
        // Asked right before a popup or fullscreen In-App message is shown. Returning nil keeps the default presenter.
        let description = "\(message.messageId) \"\(message.text ?? "")\""
        NSLog("[InAppDisplayTest] About to present %@", description)
        UserDefaults.standard.set(description, forKey: MyMessageHandlingDelegate.lastPresentedKey)
        return nil
    }
}

