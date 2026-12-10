import { createHash, timingSafeEqual } from "node:crypto";
import { getSettings, loadApiKeyMap, loadTeamAllowedTags, resolveConfigPath, } from "./config.js";
let keyMapCache = null;
let teamTagsCache = null;
function keyMap() {
    if (!keyMapCache) {
        const s = getSettings();
        keyMapCache = loadApiKeyMap(resolveConfigPath(s.apiKeysConfig));
    }
    return keyMapCache;
}
function teamTags() {
    if (!teamTagsCache) {
        const s = getSettings();
        teamTagsCache = loadTeamAllowedTags(resolveConfigPath(s.teamsConfig));
    }
    return teamTagsCache;
}
export function resetAuthCache() {
    keyMapCache = null;
    teamTagsCache = null;
}
export class HttpError extends Error {
    statusCode;
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
    }
}
export function hashForLog(value) {
    return createHash("sha256").update(value, "utf8").digest("hex").slice(0, 16);
}
/** Configured key values, used only to redact them from logs. */
export function knownApiKeys() {
    try {
        return Object.keys(keyMap());
    }
    catch {
        return [];
    }
}
export function constantTimeKeyCheck(provided, expected) {
    const a = Buffer.from(provided, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length)
        return false;
    return timingSafeEqual(a, b);
}
/** Look up the caller's team. Compares against every key in constant time per key. */
export function resolveTeamFromApiKey(apiKey) {
    let team;
    for (const [key, t] of Object.entries(keyMap())) {
        if (constantTimeKeyCheck(apiKey, key))
            team = t;
    }
    if (!team) {
        throw new HttpError(401, "Invalid API key");
    }
    return team;
}
export function allowedTeamsForCaller(team) {
    const tags = teamTags()[team];
    if (!tags?.length) {
        throw new HttpError(403, "Unknown team");
    }
    return new Set(tags);
}
export function teamMayAccessChunk(callerTeam, chunkTeam) {
    return allowedTeamsForCaller(callerTeam).has(chunkTeam);
}
export function requireApiKey(header) {
    const value = Array.isArray(header) ? header[0] : header;
    if (!value) {
        throw new HttpError(401, "Missing X-API-Key header");
    }
    resolveTeamFromApiKey(value);
    return value;
}
