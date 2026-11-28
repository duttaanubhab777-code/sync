# Sync for Android (Capacitor)

The `mobile/` directory contains the native Android wrapper for Sync. The Android app does not run a separate application server. Instead, the native shell loads the live web application from [https://sync-5lfm.onrender.com](https://sync-5lfm.onrender.com).

## Push Notifications with Firebase Cloud Messaging

Sync supports rich Android push notifications, including when the app is in the background or has been removed from the recent-apps screen.

- **Circular avatars:** Notifications display the sender's profile photo in a circular frame. If no photo is available, Sync displays a circular badge containing the sender's initials.
- **Message grouping (`MessagingStyle`):** Consecutive messages from the same conversation are grouped into a single notification instead of appearing as separate cards. The notification can show a summary such as `3 new messages`.
- **Group conversations and image previews:** Group notifications display the group name and identify the sender of each message. Image messages and Admin Notices can display expanded image previews using Android's `BigPictureStyle`.
- **Direct navigation:** Selecting a notification opens the relevant conversation (for example, `/chats/<id>`) and clears the notification stack associated with that conversation.

## Configure Firebase Credentials on Render

1. Open the Firebase Console and select **Project settings → Service accounts**.
2. Select **Generate new private key** and download the service-account JSON file.
3. Open the Render Dashboard, select the `sync` service, and go to **Environment**.
4. Configure Firebase credentials using either of the following approaches.

### Option 1: Use One Environment Variable (Recommended)

Set `FIREBASE_SERVICE_ACCOUNT_JSON` to the complete contents of the downloaded JSON file. Copy the JSON exactly as provided. You may paste it as a single line or preserve its original formatting if the Render environment editor supports it.

### Option 2: Use Three Separate Environment Variables

Copy the corresponding values from the downloaded JSON file and add them to Render:

- `FIREBASE_PROJECT_ID` — the Firebase project ID (currently `sync-34886`).
- `FIREBASE_CLIENT_EMAIL` — the value of the JSON file's `client_email` field, for example `firebase-adminsdk-xxxxx@sync-34886.iam.gserviceaccount.com`.
- `FIREBASE_PRIVATE_KEY` — the complete value of the JSON file's `private_key` field, including the `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` lines. Preserve the newline characters.

**Security:** Never commit the service-account JSON file or expose its private key in frontend code, public documentation, screenshots, or logs.

## How Updates Are Delivered

| Changed area | Required action |
| --- | --- |
| Frontend UI, chat features, or bug fixes (`frontend/`) | Push the changes to GitHub. Render deploys the updated web application, and the Android wrapper loads the latest version the next time it opens or refreshes. |
| Node.js backend (`node-backend/`) | Push the changes to GitHub. Render deploys the backend. |
| Native Android configuration (`mobile/`), including permissions, icons, native plugins, or `google-services.json` | Push the changes to GitHub. GitHub Actions builds a new APK. |

## Build and Download the APK

1. Commit and push your changes to the repository.
2. Open **GitHub → Actions** and select **Build Android APK**. The first build usually takes approximately 5–10 minutes. To start a build manually, select **Run workflow**.
3. When the workflow finishes, open the repository's **Releases** page.
4. Under **Sync Android (latest)**, download `Sync.apk` and install it on your Android device. Android may ask you to allow Chrome or the relevant installer to install apps from unknown sources.

The workflow uses the configured signing key (`debug.keystore`) so that a compatible new APK can be installed as an update to the existing app rather than requiring an uninstall first. Keep the signing key consistent across builds.

## Important Files

- `capacitor.config.json` — Defines the app name, live application URL, status bar, push notification, and splash-screen settings.
- `google-services.json` — Firebase Android configuration for package `com.sync.chat` and project `sync-34886`. Treat this file according to your Firebase configuration and repository security requirements.
- `www/offline.html` — Displays the offline screen when there is no internet connection and server-startup information while the Render service is waking up.
- `scripts/customize-android.sh` — Configures Android permissions, app icons, splash screen assets, `google-services.json`, and the WhatsApp-style `SyncMessagingService.java` and `MainActivity.java` integration.
- `debug.keystore` — Signing key used for directly distributed APK builds. Do not replace it between builds if users need to install updates over an existing installation.
