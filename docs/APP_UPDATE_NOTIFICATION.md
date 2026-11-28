# Android App Update Notifications

When a new APK release is published, Sync sends an update notification to Android app users only. The notification provides **Update Now** and **Later** actions. This feature is separate from the existing Admin Notice system, which remains unchanged.

## How It Works

1. GitHub Actions builds a new APK and publishes a release named `android-v1.0.<build>`.
2. The server detects the new build and sends a push notification with `type = app_update` to Android devices registered through Firebase Cloud Messaging (FCM). There are two detection methods:
   - **GitHub Actions trigger:** At the end of the workflow, GitHub Actions sends `POST /api/v1/updates/notify` with the configured secret. The notification is triggered immediately.
   - **Scheduled release check:** The server checks GitHub Releases every five minutes. This fallback works even when the GitHub Actions secret is not configured.
3. Each build is announced only once. The server records processed builds in the `AppUpdateState` collection. On its first startup, it records the latest existing release without notifying users about older releases.
4. When a user selects **Update Now**, the APK downloads and a progress notification is displayed. After the download completes, Android displays an **Update ready to install** notification. If Sync is open, the installer can be launched directly.
5. The first installation requires the user to grant the **Install unknown apps → Sync** permission. Android also requires the user to confirm the installation using the system **Install** button.

## Configuration

- **Render (Node backend):** Keep the existing `FIREBASE_*` environment variables configured. Optionally, set `APP_UPDATE_NOTIFY_SECRET`.
- **GitHub Actions:** Open the repository's **Settings → Secrets and variables → Actions** and add `APP_UPDATE_NOTIFY_SECRET`. Its value must match the value configured on Render. You may also set `SYNC_API_URL`; the default is `https://sync-5lfm.onrender.com`.
- **Initial installation:** Install an APK that includes this feature once. Subsequent app updates can then be delivered through update notifications.
- **Older APK versions:** Versions that do not include this feature display the update notification like a regular message. Selecting it opens the app's Updates page.
