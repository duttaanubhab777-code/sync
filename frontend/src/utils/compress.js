// Single entry point for shrinking media before upload.
// Both images (image.js) and videos (video.js) are compressed here; progress UI ("Compressing... 40%") is already wired up.
//
// compressMediaFile(file, { onProgress, signal, force, trim }) always returns a File (falls back to original on failure) and never throws.
// Only exception: when trim = { start, end } is requested and trimming fails, it throws (to prevent posting an untrimmed video).
// onProgress(0..100, { current, duration }) is optional: invoked by compressors that report progress (video).
// signal (AbortSignal) is optional: aborting stops video compression and returns the original file (for the "Send original" button).
import { compressImageFile } from "./image.js";
import { compressVideoFile } from "./video.js";

export const compressMediaFile = async (file, { onProgress, signal, force = false, trim = null } = {}) => {
    try {
        const type = String(file?.type || "").toLowerCase();
        // Some Android WebView file pickers return an empty MIME type, so detect video by extension as well
        const looksVideo =
            type.startsWith("video/") || (!type && /\.(mp4|mov|webm|m4v|3gp)$/i.test(file?.name || ""));
        if (type.startsWith("image/")) return await compressImageFile(file);
        if (looksVideo) return await compressVideoFile(file, { onProgress, signal, force, trim });
        return file;
    } catch (err) {
        if (trim && err?.message && /trim/i.test(err.message)) throw err;
        return file;
    }
};
