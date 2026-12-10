import React from "react";
import useUploadQueue from "../../hooks/useUploadQueue.js";
import { skipCompression } from "../../services/outbox.js";
import { SEND_ORIGINAL_MAX_BYTES } from "../../services/media.js";
import UploadProgressCard from "../UploadProgressCard.jsx";

// Card shown while a chat video is compressing (includes "Send original" button only when under 25 MB).
// Separate component so progress updates do not re-render the entire ChatPage.
export default function CompressingCard({ conversationId }) {
    const queue = useUploadQueue();
    const job = queue.find(
        j =>
            j.kind !== "story" &&
            j.stage === "compressing" &&
            String(j.conversationId) === String(conversationId)
    );
    if (!job || !job.info) return null;
    const canSendOriginal = Number(job.size || 0) < SEND_ORIGINAL_MAX_BYTES;
    return (
        <UploadProgressCard
            info={job.info}
            onSkip={canSendOriginal ? () => skipCompression(job.id) : undefined}
        />
    );
}
