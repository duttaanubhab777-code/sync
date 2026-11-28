# Background Upload and Offline-Safe Message Sending

This document records the files introduced or updated for background uploads, persistent upload queues, and reliable sending on unstable networks.

## New Files

- `frontend/src/services/outbox.js` — Maintains the background upload queue and stores queued files in IndexedDB so uploads can resume after the app is closed or restarted.
- `frontend/src/hooks/useUploadQueue.js` — Provides React components with access to the upload queue.
- `frontend/src/components/chat/UploadBubbleOverlay.jsx` — Displays upload progress, the **Waiting for network…** state, and retry controls on upload bubbles.
- `frontend/src/components/chat/CompressingCard.jsx` — Displays video-compression progress and provides a **Send original** option.

## Updated Files

- `frontend/src/services/media.js` — Adds retry and resume handling, offline waiting, stalled-upload detection, chunked uploads for large files, and a 100 MB video limit.
- `frontend/src/services/socket.js` — Adds acknowledgement timeouts, persists the offline message queue on the device, and improves reconnection handling.
- `frontend/src/store/chatSlice.js` — Adds retry and remove reducers, preserves pending messages across chat refreshes, and prevents duplicate sends.
- `frontend/src/pages/ChatPage.jsx` — Routes uploads through the queue without blocking the message composer.
- `frontend/src/components/AppLayout.jsx` and `frontend/src/hooks/useSignOut.js` — Initialize and reset the upload outbox as part of the application lifecycle and sign-out flow.
- `frontend/src/components/UploadProgressCard.jsx` — Adds a dedicated waiting state for queued uploads.
- `frontend/src/styles/upload-card.css` — Provides styling for upload cards and their progress states.
- `mobile/scripts/customize-android.sh` — Configures the `UploadKeepAliveService` foreground service and its required Android permission.
