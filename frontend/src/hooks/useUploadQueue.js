import { useSyncExternalStore } from "react";
import { getOutboxSnapshot, subscribeOutbox } from "../services/outbox.js";

// All active/failed uploads (from the background queue)
export default function useUploadQueue() {
    return useSyncExternalStore(subscribeOutbox, getOutboxSnapshot, getOutboxSnapshot);
}
