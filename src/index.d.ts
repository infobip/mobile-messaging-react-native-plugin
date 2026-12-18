//
//  index.d.ts
//  MobileMessagingReactNative
//
//  Copyright (c) 2016-2025 Infobip Limited
//  Licensed under the Apache License, Version 2.0
//

import type {EmitterSubscription} from 'react-native';
export {default as ChatView, ChatViewHandle, ChatViewProps} from './components/ChatView';

export declare namespace MobileMessagingReactNative {
    export type ChatUIMode = 'auto' | 'light' | 'dark';

    export type OS = 'Android' | 'iOS';
    export type Gender = 'Male' | 'Female';
    export type Event = 'messageReceived' |
        'notificationTapped' |
        'tokenReceived' |
        'registrationUpdated' |
        'actionTapped' |
        'installationUpdated' |
        'userUpdated' |
        'personalized' |
        'depersonalized' |
        'inAppChat.availabilityUpdated' |
        'inAppChat.unreadMessageCounterUpdated' |
        'deeplink' |
        'inAppChat.viewStateChanged' |
        'inAppChat.configurationSynced' |
        'inAppChat.livechatRegistrationIdUpdated';

    export interface Configuration {
        /**
         * The application code of your Application from Push Portal website
         */
        applicationCode: string;
        webRTCUI?: {
            configurationId: string;
        };
        inAppChatEnabled?: boolean;
        /**
         * Enables automatic In-app chat navigation on chat push notification taps.
         * Defaults to false, leaving navigation to the application.
         */
        inAppChatPushNavigationEnabled?: boolean;
        fullFeaturedInAppsEnabled?: boolean;
        /**
         * Whether In-App messages may be displayed from the start, true by default. It only controls the display, so
         * `fullFeaturedInAppsEnabled` is still needed. Set it to false to pause the display until your UI is ready,
         * for example until the user has logged in, and allow it with `setFullFeaturedInAppDisplayEnabled(true)`.
         */
        fullFeaturedInAppDisplayEnabled?: boolean;
        /**
         * Message storage save callback
         */
        messageStorage?: CustomMessageStorage;
        defaultMessageStorage?: boolean;
        logging?: boolean;
        ios?: {
            notificationTypes?: string[];
        };
        android?: {
            notificationIcon?: string; // a resource name for a status bar icon (without extension), located in 'android/src/main/res/mipmap'
            multipleNotifications?: boolean;
            withBannerForegroundNotificationsEnabled?: boolean;
            notificationAccentColor?: string;
            firebaseOptions?: {
                apiKey: string;
                applicationId: string;
                databaseUrl?: string;
                gaTrackingId?: string;
                gcmSenderId?: string;
                storageBucket?: string;
                projectId: string;
            };
            notificationChannelId?: string;
            notificationChannelName?: string;
            notificationSound?: string;
            /** Android only. Preserve app-managed FCM token lifecycle during
             * depersonalization/repersonalization. Defaults to `false`.
             */
            appManagedFcmTokenLifecycle?: boolean;
        };
        privacySettings?: {
            userDataPersistingDisabled?: boolean;
            carrierInfoSendingDisabled?: boolean;
            systemInfoSendingDisabled?: boolean
        };
        notificationCategories?: [
            {
                identifier?: string;
                actions?: [
                    {
                        identifier?: string;
                        title?: string;
                        foreground?: boolean;
                        authenticationRequired?: boolean;
                        moRequired?: boolean;
                        destructive?: boolean;
                        icon?: string;
                        textInputActionButtonTitle?: string;
                        textInputPlaceholder?: string
                    }]
            }];
        userDataJwt?: string;
        backendBaseURL?: string;
        /**
         * Optional list of trusted domains, e.g. ['example.com', 'trusted.org'].
         * When set, the SDK opens only web view and browser URLs whose host matches one of these domains or their subdomains.
         * If not set or empty, all URLs are allowed.
         */
        trustedDomains?: string[];
    }

    export interface UserData {
        externalUserId?: string;
        firstName?: string;
        lastName?: string;
        middleName?: string;
        gender?: Gender;
        birthday?: string;
        phones?: string[];
        emails?: string[];
        tags?: string[];
        customAttributes?: Record<string, string | number | boolean | object[]>;
    }

    export interface Installation {
        pushRegistrationId?: string;
        isPrimaryDevice?: boolean;
        isPushRegistrationEnabled?: boolean;
        notificationsEnabled?: boolean;
        sdkVersion?: string;
        appVersion?: string;
        os?: OS;
        osVersion?: string;
        deviceManufacturer?: string;
        deviceModel?: string;
        deviceSecure?: boolean;
        language?: string;
        deviceTimezoneId?: string;
        applicationUserId?: string;
        deviceName?: string;
        customAttributes?: Record<string, string | number | boolean>;
    }

    export interface UserIdentity {
        phones?: string[];
        emails?: string[];
        externalUserId?: string;
    }

    export interface MMInbox {
        countTotal: number;
        countUnread: number;
        countTotalFiltered?: number;
        countUnreadFiltered?: number;
        messages?: Message[];
        nextCursor?: string;
    }

    export interface MMInboxFilterOptions {
        fromDateTime?: string;
        toDateTime?: string;
        topic?: string;
        topics?: string[];
        limit?: number;
        cursor?: string | null;
    }

    export interface PersonalizeContext {
        userIdentity: UserIdentity;
        userAttributes?: Record<string, string | number | boolean | object[]>;
        forceDepersonalize?: boolean;
        keepAsLead?: boolean;
        setDeviceAsPrimary?: boolean;
    }

    export interface Message {
        messageId: string;
        topic?: string;
        title?: string;
        body?: string;
        sound?: string;
        silent?: string;
        customPayload?: Record<string, string>;
        internalData?: string;
        sentTimestamp?: number;
        receivedTimestamp?: number;
        seenDate?: number;
        contentUrl?: string;
        seen?: boolean;
        originalPayload?: Record<string, string>; // iOS only
        vibrate?: boolean; // Android only
        icon?: string; // Android only
        category?: string; // Android only
        chat?: boolean;
        browserUrl?: string;
        deeplink?: string;
        webViewUrl?: string;
        inAppOpenTitle?: string;
        inAppDismissTitle?: string;
    }

    export interface MobileMessagingError {
        code: string;
        description: string;
        domain?: string;
    }

    export interface ChatConfig {
        ios?: {
            shouldBePresentedModally: boolean;
        };
    }


    export interface DefaultMessageStorage {
        find(messageId: string, onSuccess: (message: Message) => void, onError: () => void): void;

        findAll(onSuccess: (messages: Message[]) => void, onError: () => void): void;

        delete(messageId: string, onSuccess: () => void, onError: () => void): void;

        deleteAll(onSuccess: () => void, onError: () => void): void;
    }

    export interface CustomMessageStorage {
        /**
         * Will be called by the plugin when messages are received and it's time to save them to the storage
         *
         * @param array of message objects to save to storage
         */
        save(messages: Message[]): void;

        /**
         * Will be called by the plugin to find a message by message id
         *
         * @param callback has to be called on completion with one parameter - found message object
         */
        find(messageId: string, callback: (message: Message | null) => void): void;

        /**
         * Will be called by the plugin to find all messages in the storage
         *
         * @param callback has to be called on completion with one parameter - an array of available messages
         */
        findAll(callback: (messages: Message[]) => void): void;

        /**
         * Will be called by the plugin when its time to initialize the storage
         */
        start(): void;

        /**
         * Will be called by the plugin when its time to deinitialize the storage
         */
        stop(): void;
    }

    export interface CustomEvent {
        definitionId: string;
        properties: Record<string, any>;
    }

    export interface ToolbarCustomization {
        titleTextAppearance: string;
        titleTextColor: string;
        titleText: string;
        titleCentered: boolean;
        backgroundColor: string;
        navigationIcon: string;
        navigationIconTint: string;
        subtitleTextAppearance: string; // android only
        subtitleTextColor: string; // android only
        subtitleText: string; // android only
        subtitleCentered: boolean;  // android only
    }

    export interface ChatCustomization {
        chatStatusBarBackgroundColor?: string;
        chatStatusBarIconsColorMode?: string;
        chatToolbar?: ToolbarCustomization;
        attachmentPreviewToolbar?: ToolbarCustomization;
        attachmentPreviewToolbarSaveMenuItemIcon?: string;
        attachmentPreviewToolbarMenuItemsIconTint?: string;
    	networkErrorText?: string;
	    networkErrorTextColor?: string;
	    networkErrorTextAppearance?: string;
        networkErrorLabelBackgroundColor?: string;
        networkErrorIcon?: string; // android only
        networkErrorIconTint?: string; // android only
        chatBannerErrorTextColor?: string;
        chatBannerErrorTextAppearance?: string; // android only
        chatBannerErrorBackgroundColor?: string;
        chatBannerErrorIcon?: string;
        chatBannerErrorIconTint?: string;
        chatFullScreenErrorTitleText?: string;
        chatFullScreenErrorTitleTextColor?: string;
        chatFullScreenErrorTitleTextAppearance?: string;
        chatFullScreenErrorDescriptionText?: string;
        chatFullScreenErrorDescriptionTextColor?: string;
        chatFullScreenErrorDescriptionTextAppearance?: string;
        chatFullScreenErrorBackgroundColor?: string;
        chatFullScreenErrorIcon?: string;
        chatFullScreenErrorIconTint?: string;
        chatFullScreenErrorRefreshButtonText?: string; // android only
        chatFullScreenErrorRefreshButtonTextColor?: string; // android only
        chatFullScreenErrorRefreshButtonVisible?: boolean; // android only
        chatBackgroundColor?: string;
        chatProgressBarColor?: string;
        chatInputTextAppearance?: string;
        chatInputTextColor?: string;
        chatInputBackgroundColor?: string;
        chatInputHintText?: string;
        chatInputHintTextColor?: string;
        chatInputAttachmentIcon?: string;
        chatInputAttachmentIconTint?: string;
        chatInputAttachmentBackgroundDrawable?: string;
        chatInputAttachmentBackgroundColor?: string;
        chatInputSendIcon?: string;
        chatInputSendIconTint?: string;
        chatInputSendBackgroundDrawable?: string;
        chatInputSendBackgroundColor?: string;
        chatInputSeparatorLineColor?: string;
        chatInputSeparatorLineVisible?: boolean;
        chatInputCursorColor?: string;
        chatInputCharCounterTextAppearance?: string;
        chatInputCharCounterDefaultColor?: string;
        chatInputCharCounterAlertColor?: string;
    }

    export interface ChatException {
        code?: number;
        name?: string;
        message?: string;
        origin?: string;
        platform?: string;
    }

    export type ChatMultithreadStrategy = 'ACTIVE' | 'ALL' | 'ALL_PLUS_NEW';

    interface Api {

        inAppChatEvents: [
            "inAppChat.availabilityUpdated",
            "inAppChat.unreadMessageCounterUpdated",
            "inAppChat.viewStateChanged",
            "inAppChat.configurationSynced",
            "inAppChat.livechatRegistrationIdUpdated"
        ];

        supportedEvents: [
            "messageReceived",
            "notificationTapped",
            "tokenReceived",
            "registrationUpdated",
            "actionTapped",
            "installationUpdated",
            "userUpdated",
            "personalized",
            "depersonalized"
        ];
        messageStorageEvents: [
            "messageStorage.start",
            "messageStorage.stop",
            "messageStorage.save",
            "messageStorage.find",
            "messageStorage.findAll"
        ];

        constructor();

        /**
         * Starts a new Mobile Messaging session.
         *
         * @param config. Configuration for Mobile Messaging
         * @param callback. callback
         * @param onInitError. Error callback
         */
        init(config: Configuration, callback: () => void, onInitError?: (error: MobileMessagingError) => void): void;

        /**
         * Add subscription to event coming from MobileMessaging library.
         *
         * @param eventName
         * @param handler will be called when event occurs
         * @return subscription, to unregister from this subscription call `unsubscribe(subscription)`
         */
        subscribe(eventName: string, handler: (data: any) => void): EmitterSubscription;

        /**
         * Unsubscribe from MobileMessaging library event.
         * This method should be used for react-native versions >= 0.65.
         */
        unsubscribe(subscription: EmitterSubscription): void;

        /**
         * Unregister all handlers from MobileMessaging library event.
         *
         */
        unregisterAllHandlers(eventName: string): void;

        /**
         * Sends an event to the server eventually, handles possible errors and do retries for you.
         *
         * @param eventData. An object containing event data
         * {
         *   definitionId: "eventDefinitionId"
         *   properties: {
         *     "stringAttribute": "string",
         *     "numberAttribute": 1,
         *     "dateAttribute": "2020-02-26T09:41:57Z",
         *     "booleanAttribute": true
         *   }
         * }
         */
        submitEvent(eventData: CustomEvent): void;

        /**
         * Sends an event to the server immediately.
         * You have to handle possible connection or server errors, do retries yourself.
         *
         * @param eventData. An object containing event data
         * {
         *   definitionId: "eventDefinitionId"
         *   properties: {
         *     "stringAttribute": "string",
         *     "numberAttribute": 1,
         *     "dateAttribute": "2020-02-26T09:41:57Z",
         *     "booleanAttribute": true
         *   }
         * }
         * @param callback will be called on result
         * @param errorCallback will be called on error, you have to handle error and do retries yourself
         */
        submitEventImmediately(eventData: CustomEvent,
                               callback: () => void,
                               errorCallback: () => void): void;


        /**
         * Saves user data to the server.
         *
         * @param userData. An object containing user data
         * @param callback will be called on success
         * @param errorCallback will be called on error
         */
        saveUser(userData: UserData,
                 callback: (userData: UserData) => void,
                 errorCallback: (error: MobileMessagingError) => void): void;

        /**
         * Fetch user data from the server.
         *
         * @param callback will be called with fetched user data on success
         * @param errorCallback will be called on error
         */
        fetchUser(callback: (userData: UserData) => void, errorCallback: (error: MobileMessagingError) => void): void;


        /**
         *Fetch mobile inbox data from the server.
         *@name fetchInboxMessages
         *@param token access token (JWT in a strictly predefined format) required for current user to have access to the Inbox messages
         *@param externalUserId External User ID is meant to be an ID of a user in an external (non-Infobip) service
         *@param filterOptions filtering options applied to messages list in response. Nullable, will return default number of messages
         *@param callback will be called on success
         *@param {Function} errorCallback will be called on error
         */
        fetchInboxMessages(token: String, externalUserId: String, filterOptions: MMInboxFilterOptions, callback: (inbox: MMInbox) => void, errorCallback: (error: MobileMessagingError) => void): void;

        /**
         *Fetch mobile inbox data from the server.
         *@name fetchInboxMessagesWithoutToken
         *@param externalUserId External User ID is meant to be an ID of a user in an external (non-Infobip) service
         *@param filterOptions filtering options applied to messages list in response. Nullable, will return default number of messages
         *@param callback will be called on success
         *@param {Function} errorCallback will be called on error
         */
        fetchInboxMessagesWithoutToken(externalUserId: String, filterOptions: MMInboxFilterOptions, callback: (inbox: MMInbox) => void, errorCallback: (error: MobileMessagingError) => void): void;

        /**
         * Delete inbox messages. Messages that are missing or already deleted count as deleted.
         *
         * @name deleteInboxMessages
         * @param token access token (JWT in a strictly predefined format) required for current user to have access to the Inbox messages
         * @param externalUserId External User ID is meant to be an ID of a user in an external (non-Infobip) service
         * @param messageIds list of inbox message identifiers to delete
         * @param callback will be called on success
         * @param {Function} errorCallback will be called on error
         */
        deleteInboxMessages(token: string, externalUserId: string, messageIds: string[], callback: () => void, errorCallback: (error: MobileMessagingError) => void): void;

        /**
         * Delete inbox messages. Messages that are missing or already deleted count as deleted.
         *
         * @name deleteInboxMessagesWithoutToken
         * @param externalUserId External User ID is meant to be an ID of a user in an external (non-Infobip) service
         * @param messageIds list of inbox message identifiers to delete
         * @param callback will be called on success
         * @param {Function} errorCallback will be called on error
         */
        deleteInboxMessagesWithoutToken(externalUserId: string, messageIds: string[], callback: () => void, errorCallback: (error: MobileMessagingError) => void): void;

        /**
         * Set inbox messages as seen.
         *
         * @name setInboxMessagesSeen
         * @param externalUserId External User ID is meant to be an ID of a user in an external (non-Infobip) service
         * @param {Function} messages list of message identifiers to mark as seen
         * @param callback will be called on success
         * @param {Function} errorCallback will be called on error
         */
        setInboxMessagesSeen(externalUserId: String, messages: String[], callback: (messages: String[]) => void, errorCallback: (error: MobileMessagingError) => void): void;

        /**
         * Gets user data from the locally stored cache.
         *
         * @param callback will be called with fetched user data on success
         * @param errorCallback will be called on error
         */
        getUser(callback: (userData: UserData) => void): void;

        /**
         * Saves installation to the server.
         *
         * @param installation. An object containing installation data
         * @param callback will be called on success
         * @param errorCallback will be called on error
         */
        saveInstallation(installation: Installation, callback: (data: Installation) => void, errorCallback: (error: MobileMessagingError) => void): void;

        /**
         * Fetches installation from the server.
         *
         * @param callback will be called on success
         * @param errorCallback will be called on error
         */
        fetchInstallation(callback: (installation: Installation) => void, errorCallback: (error: MobileMessagingError) => void): void;

        /**
         * Gets locally cached installation.
         *
         * @param callback will be called on success
         * @param errorCallback will be called on error
         */
        getInstallation(callback: (installation: Installation) => void): void;

        /**
         * Sets any installation as primary for this user.
         *
         * @param pushRegistrationId of an installation
         * @param primary or not
         * @param callback will be called on success
         * @param errorCallback will be called on error
         */
        setInstallationAsPrimary(pushRegistrationId: string, primary: boolean, callback: (installation: Installation) => void, errorCallback: (error: MobileMessagingError) => void): void;

        /**
         * Performs personalization of the current installation on the platform.
         *
         * @param context. An object containing user identity information as well as additional user attributes.
         * @param callback will be called on success
         * @param errorCallback will be called on error
         */
        personalize(context: PersonalizeContext, callback: (personalizeContext: PersonalizeContext) => void, errorCallback: (error: MobileMessagingError) => void): void;

        /**
         * Performs depersonalization of the current installation on the platform.
         *
         * @param callback will be called on success
         * @param errorCallback will be called on error
         */
        depersonalize(callback: (personalizeContext: PersonalizeContext) => void, errorCallback: (error: MobileMessagingError) => void): void;

        /**
         * Performs depersonalization of the installation referenced by pushRegistrationId.
         *
         * @param pushRegistrationId of the remote installation to depersonalize
         * @param callback will be called on success
         * @param errorCallback will be called on error
         */
        depersonalizeInstallation(pushRegistrationId: string, callback: (installation: Installation) => void, errorCallback: (error: MobileMessagingError) => void): void;

        /**
         * Mark messages as seen
         *
         * @param messageIds of identifiers of message to mark as seen
         * @param callback will be called upon completion
         * @param errorCallback will be called on error
         */
        markMessagesSeen(messageIds: string[], callback: (messages: Message[]) => void, errorCallback: (error: MobileMessagingError) => void): void;

        /**
         * Displays built-in error dialog so that user can resolve errors during sdk initialization.
         *
         * @param errorCode to display dialog for
         * @param callback will be called upon completion
         * @param errorCallback will be called on error
         */
        showDialogForError(errorCode: number, callback: () => void, errorCallback: (error: MobileMessagingError) => void): void;

        defaultMessageStorage(): DefaultMessageStorage | undefined;

        /**
         * Displays chat view
         * @param config
         */
        showChat(config ?: ChatConfig): void;


        /**
         * Set custom style of the legacy In-app chat design.
         * @deprecated Legacy design only. Use the new design with setUIMode() instead.
         * @param customization various colors in hex format, texts, margins etc.
         * example:
         * {
         *   chatTitleText: "Chat",
         *   chatTitleTextColor: "#FFFFFF",
         *   ...
         * }
         */
        setChatCustomization(customization: ChatCustomization): void;

        /**
         * Set the In-app chat color mode before opening chat on Android.
         * On iOS, also updates the current chat. Use ChatViewHandle.setUIMode() for an attached Android ChatView.
         */
        setUIMode(mode: ChatUIMode): void;

        /**
         * Set widget theme for legacy In-app chat messages.
         * @deprecated Legacy design only. Use the new design with setUIMode() instead.
         * @param widgetTheme the name of the existing widget theme to be applied to customize the chat messages.
         */
        setWidgetTheme(widgetTheme: string): void;

        /**
         * Set contextual data of the Livechat Widget.
         * If the function is called when the chat is loaded, data will be sent immediately, otherwise they will be sent to the chat once it is loaded.
         * Every function invocation will overwrite the previous contextual data.
         *
         * @name sendContextualData
         * @param data contextual data in the form of JSON string
         * @param chatMultiThreadStrategy multi-thread strategy: 'ACTIVE', 'ALL', 'ALL_PLUS_NEW'
         * @param {Function} onSuccess success callback
         * @param {Function} onError error callback
         */
        sendContextualData(data: string, chatMultiThreadStrategy: ChatMultithreadStrategy, onSuccess: () => void, onError: (error: MobileMessagingError) => void): void;

        /**
         * Set chat language
         * @name setLanguage
         * @param localeString locale code to be set
         * @param {Function} onSuccess success callback
         * @param {Function} onError error callback
         */
        setLanguage(localeString: string, onSuccess: (language: any) => void, onError: (error: MobileMessagingError) => void): void;

        /**
         * Returns unread in-app chat push messages counter.
         * The counter increments each time the application receives in-app chat push message
         * (this usually happens when chat screen is inactive or the application is in background/terminated state).
         * @name getMessageCounter
         * @param {Function} onResult message count callback
         */
        getMessageCounter(onResult: (counter: number) => void): void;

        /**
         * MobileMessaging plugin automatically resets the counter to 0 whenever user opens the in-app chat screen.
         * However, use the following API in case you need to manually reset the counter.
         * @name resetMessageCounter
         */
        resetMessageCounter(): void;

        /**
         * Checks whether the in-app chat is ready to be shown to the user
         * In-app chat is considered ready when the widget configuration has been synced and Infobip's unique push registration ID has been issued.
         * @name isChatAvailable
         * @param {Function} onResult callback with boolean indicating if chat is available
         */
        isChatAvailable(onResult: (isAvailable: boolean) => void): void;

        /**
         * This method is iOS only and it has no effect in Android.
         * Navigates to THREAD_LIST view in multithread widget if in-app chat is shown as React Component.
         * @name showThreadsList
         */
        showThreadsList(): void;

        /**
         * Sets the JWT provider used to authenticate in-app chat sessions.
         *
         * The `jwtProvider` is a callback function that returns a JSON Web Token (JWT)
         * used for chat authentication. It supports both **synchronous** and **asynchronous** approaches:
         *
         * ### Synchronous usage:
         * ```ts
         * mobileMessaging.setChatJwtProvider(() => {
         *   return "your_token"; // Return a valid JWT string directly
         * });
         * ```
         *
         * ### Asynchronous usage:
         * ```ts
         * mobileMessaging.setChatJwtProvider(async () => {
         *   const jwt = await getChatToken(...);
         *   return jwt; // Return a Promise<string> that resolves to a valid JWT
         * });
         * ```
         *
         * > ⚠️ On Android, this callback may be invoked multiple times during the widget's lifecycle
         * (e.g., due to screen orientation changes or network reconnection).
         * It is important to return a **fresh and valid JWT** each time.
         *
         * @param jwtProvider A callback function that returns a JWT string or a Promise that resolves to one.
         * @param onError Optional error handler for catching exceptions thrown during JWT generation.
         */
        setChatJwtProvider(jwtProvider: () => string | Promise<string>, onError?: (error: Error) => void): void;

        /**
         * Sets the chat exception handler in case you want to intercept and
         * display the errors coming from the chat on your own (instead of relying on the prebuild error banners).
         *
         * The `exceptionHandler` is a function that receives the exception. Passing `null` will remove the previously set handler.
         *
         * ```ts
         * mobileMessaging.setChatExceptionHandler((exception) => {
         *   console.log("Chat exception occurred:", exception);
         * });
         * ```
         *
         * @param exceptionHandler A function that receives an ChatException when it happens. Passing `null` will remove the previously set handler.
         * @param onError Optional error handler for catching exceptions thrown when listening for exceptions.
         */
        setChatExceptionHandler(exceptionHandler?: (exception?: ChatException) => void, onError?: (error: Error) => void): void;

        /**
         * Registering for POST_NOTIFICATIONS permission for Android 13+
         */
        registerForAndroidRemoteNotifications(): void;

        /**
         * Pauses or allows the display of In-App messages while the app is running.
         *
         * While paused, In-App messages are still received, their delivery is reported and `messageReceived` is
         * triggered, but they aren't shown. Only the most recent one (by send time) is kept, in memory, and it's shown
         * once the display is allowed again and the app is in the foreground, if it hasn't expired. Pausing doesn't
         * close a message that is already on the screen. Mirror push notifications aren't affected.
         *
         * The value isn't stored: every app start uses `fullFeaturedInAppDisplayEnabled` from the configuration.
         * @param enabled whether In-App messages may be displayed
         * @param onSuccess called once the value is applied, not when a message appears
         * @param onError called with an error, code `NOT_INITIALIZED` if `init` wasn't called yet
         */
        setFullFeaturedInAppDisplayEnabled(enabled: boolean, onSuccess?: () => void, onError?: (error: MobileMessagingError) => void): void;

        /**
         * Whether In-App messages may currently be displayed. See `setFullFeaturedInAppDisplayEnabled`.
         * Before `init`, it returns the default value, `true`.
         * @param onResult callback with the current value
         */
        getFullFeaturedInAppDisplayEnabled(onResult: (enabled: boolean) => void): void;

        /**
         * This method is iOS only and it has no effect in Android.
         * Used to reset the In-app chat connection. The correct usage is to call it after stopConnection, when we want the messages to reappear, and push
         * notifications to stop.
         * In Android In-app chat connection is automatically established and stopped based on component lifecycle. Chat connection is active only when Lifecycle.State is at least Lifecycle.State.STARTED. Chat connection is stopped when Lifecycle.State is below Lifecycle.State.STARTED.
         * @name restartConnection
         */
        restartConnection(): void;

        /**
         * This method is iOS only and it has no effect in Android.
         * Used to stop In-app chat connection. This has two effects: the chat message is cleared, and push notifications from incoming messages events
         * start coming again to the device, even with the In-app chat in foreground. In order for the chat messages to reappear, simply call restartConnection.
         * In Android In-app chat connection is automatically established and stopped based on component lifecycle. Chat connection is active only when Lifecycle.State is at least Lifecycle.State.STARTED. Chat connection is stopped when Lifecycle.State is below Lifecycle.State.STARTED.
         * @name stopConnection
         */
        stopConnection(): void;

        /**
         * Set and override default push notification title for in-app chat messages.
         * @param title for notifications to be set
         * @name setChatPushTitle
         */
        setChatPushTitle(title: string): void;

        /**
         * Set and override default push notification body for in-app chat messages.
         * @param body for notifications to be set
         * @name setChatPushBody
         */
        setChatPushBody(body: string): void;

        /**
         * Set chat domain to be used in in-app chat widget.
         * > ⚠️ Do not use this method if you are not instructed to do so by Infobip support.
         * @param domain for chat widget to be set
         * @name setChatDomain
         */
        setChatDomain(domain?: string): void;

        /**
         * Cleans up the SDK, removing all data and stopping all services.
         * After cleanup, you should call init() again with a new configuration to restart the SDK.
         * JWT supplier is also cleared during cleanup.
         *
         * @param onSuccess will be called on success
         * @param onError will be called on error
         */
        cleanup(onSuccess: () => void, onError: (error: MobileMessagingError) => void): void;

        /**
         * Set JSON Web Token for user data operations and personalization.
         * @param jwt JWT token in predefined format
         * @param onSuccess will be called on success
         * @param onError will be called on error
         * @name setUserDataJwt
         */
        setUserDataJwt(jwt: string | null, onSuccess: () => void, onError: (error: MobileMessagingError) => void): void;
    }
}

export declare var mobileMessaging: MobileMessagingReactNative.Api;

declare namespace WebRTCUI {
  import MobileMessagingError = MobileMessagingReactNative.MobileMessagingError;
  /**
   * Manually enable WebRTCUI calls.
   * @name enableCalls
   * @param identity String to be used as identity for the WebRTC registration. If left empty, push registration Id will be used instead
   * @param {Function} onSuccess success callback
   * @param {Function} onError error callback
   */
  function enableCalls(
    identity: string,
    onSuccess: () => void,
    onError: (error: MobileMessagingError) => void
  ): void;

  /**
   * Manually enable WebRTCUI LiveChat calls.
   * @name enableChatCalls
   * @param {Function} onSuccess success callback
   * @param {Function} onError error callback
   */
  function enableChatCalls(
    onSuccess: () => void,
    onError: (error: MobileMessagingError) => void
  ): void;

  /**
   * Manually disable WebRTCUI calls if they were previously enabled. Note: This action may need up to half a minute to be completed,
   * and calls may still be received in the meantime.
   * @name disableCalls
   * @param {Function} onSuccess success callback
   * @param {Function} onError error callback
   */
  function disableCalls(
    onSuccess: () => void,
    onError: (error: MobileMessagingError) => void
  ): void;
}

export declare const webRTCUI: typeof WebRTCUI;
