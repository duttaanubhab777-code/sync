import { CommitAnnouncement } from "../models/commit-announcement.model.js";
import {
    sendOfficialBroadcast,
    sendOfficialGroupPost
} from "./official.service.js";

/*
 * Every git commit message becomes an auto-announcement:
 *   On GitHub Actions push, POST /api/v1/commits/announce → this service
 *   → (1) Broadcast card + push to everyone's personal "Sync" DM
 *   → (2) Same card posted in the official "Sync" group
 *
 * Commit message guidelines (Conventional Commits look best):
 *   feat(chat): Poll votes now show who voted      ← First line = card title
 *   - See who voted for each option                ← Remaining lines = card body (converted to • bullets)
 *   - New emoji picker for reactions
 * To opt out, include [skip announce] anywhere in the message.
 */

const MAX_INDIVIDUAL = 5; // If more commits than this arrive at once, send a single summary card
const SKIP_MARKER = /\[(?:skip|no)[ -]?announce\]/i;
const TRAILER = /^(co-authored-by|signed-off-by|change-id|reviewed-by)\s*:/i;
const CONVENTIONAL = /^(\w+)(?:\(([^)]*)\))?(!)?:\s*(.+)$/;

const TYPE_TAGS = {
    feat: "New Feature",
    feature: "New Feature",
    fix: "Fix",
    bugfix: "Fix",
    hotfix: "Fix",
    perf: "Performance",
    ui: "Design",
    style: "Design",
    design: "Design",
    refactor: "Improvement",
    improve: "Improvement",
    security: "Security",
    docs: "Update",
    chore: "Update",
    build: "Update",
    ci: "Update",
    test: "Update"
};

const FALLBACK_BODY = {
    "New Feature": "A new feature just landed in Sync. Open the app to try it out!",
    Fix: "We fixed an issue to make Sync smoother and more reliable.",
    Performance: "Sync is now faster and more responsive.",
    Design: "Sync just got a fresh new look in some places.",
    Improvement: "We improved Sync behind the scenes.",
    Security: "We strengthened Sync's security.",
    Update: "A new update is now live on Sync."
};

const skipTypes = () =>
    new Set(
        String(process.env.COMMIT_ANNOUNCE_SKIP_TYPES || "")
            .split(",")
            .map(t => t.trim().toLowerCase())
            .filter(Boolean)
    );

const capitalise = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// Commit message → { title, body, tag, type } (null if not eligible for announcement)
export const parseCommitMessage = rawMessage => {
    const raw = String(rawMessage || "").replace(/\r/g, "").trim();
    if (!raw) return null;
    if (SKIP_MARKER.test(raw)) return null;

    const lines = raw.split("\n");
    const subject = lines[0].trim();
    if (!subject || /^merge\b/i.test(subject)) return null;

    let type = "";
    let title = subject;
    const m = CONVENTIONAL.exec(subject);
    if (m) {
        type = m[1].toLowerCase();
        title = m[4].trim();
    }
    if (skipTypes().has(type)) return null;

    const tag = TYPE_TAGS[type] || "Update";

    const bodyLines = [];
    for (const line of lines.slice(1)) {
        const t = line.trim();
        if (TRAILER.test(t)) continue;
        bodyLines.push(
            /^[-*]\s+/.test(t) ? `• ${t.replace(/^[-*]\s+/, "")}` : t
        );
    }
    const body = bodyLines
        .join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

    return {
        title: capitalise(title).slice(0, 120),
        body: (body || FALLBACK_BODY[tag]).slice(0, 1500),
        tag,
        type
    };
};

const deliver = async (card, key, io) => {
    // Try both destinations independently: failure in one does not block the other
    const [dm, group] = await Promise.allSettled([
        sendOfficialBroadcast({ ...card, broadcastKey: key }, io),
        sendOfficialGroupPost({ ...card, broadcastKey: key }, io)
    ]);
    if (dm.status === "rejected") {
        console.error("[Commit Announce DM]", dm.reason?.message || dm.reason);
    }
    if (group.status === "rejected") {
        console.error("[Commit Announce Group]", group.reason?.message || group.reason);
    }
    // If both fail, treat as "not sent" so it can be retried on the next attempt
    if (dm.status === "rejected" && group.status === "rejected") {
        throw new Error("Announcement delivery failed");
    }
    return {
        deliveredCount:
            dm.status === "fulfilled" ? dm.value.deliveredCount : 0,
        groupPosted: group.status === "fulfilled" && Boolean(group.value.posted)
    };
};

const record = (shas, subject, tag, result) =>
    CommitAnnouncement.bulkWrite(
        shas.map(sha => ({
            updateOne: {
                filter: { sha },
                update: {
                    $setOnInsert: {
                        sha,
                        subject: subject.slice(0, 200),
                        tag,
                        deliveredCount: result.deliveredCount,
                        groupPosted: result.groupPosted,
                        announcedAt: new Date()
                    }
                },
                upsert: true
            }
        }))
    );

/**
 * commits: [{ id, message }] — List of commits from GitHub push event (oldest to newest)
 * Returns: { announced, skipped, summarized }
 */
export const announceCommits = async (commits, io) => {
    const seen = new Set();
    const candidates = [];
    for (const c of Array.isArray(commits) ? commits : []) {
        const sha = String(c?.id || "").trim();
        if (!/^[0-9a-f]{7,64}$/i.test(sha) || seen.has(sha)) continue;
        seen.add(sha);
        const card = parseCommitMessage(c?.message);
        if (card) candidates.push({ sha, card });
    }

    // Skip commits already announced (prevents duplicates on GitHub retry / workflow rerun)
    const done = new Set(
        (
            await CommitAnnouncement.find(
                { sha: { $in: candidates.map(c => c.sha) } },
                { sha: 1 }
            ).lean()
        ).map(r => r.sha)
    );
    const fresh = candidates.filter(c => !done.has(c.sha));
    const skipped = seen.size - fresh.length;
    if (fresh.length === 0) return { announced: 0, skipped, summarized: false };

    // When many commits arrive at once, send a single summary card instead of spamming users
    if (fresh.length > MAX_INDIVIDUAL) {
        const lines = fresh.map(c => `• ${c.card.title}`).join("\n");
        const card = {
            title: `${fresh.length} new updates in Sync`,
            body: lines.slice(0, 1500),
            tag: "Update"
        };
        const key = `commits:${fresh[fresh.length - 1].sha}`;
        const result = await deliver(card, key, io);
        await record(fresh.map(c => c.sha), card.title, card.tag, result);
        return { announced: 1, skipped, summarized: true };
    }

    let announced = 0;
    for (const { sha, card } of fresh) {
        const result = await deliver(card, `commit:${sha}`, io);
        await record([sha], card.title, card.tag, result);
        announced += 1;
    }
    return { announced, skipped, summarized: false };
};
