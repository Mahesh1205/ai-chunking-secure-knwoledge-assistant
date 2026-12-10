import type { Outcome } from "./models.js";
export type AuditOutcome = Outcome | "unauthorized" | "bad_request";
/**
 * Remove anything that looks like a credential before the query is logged:
 * configured API keys, plus long opaque tokens (sk-..., hex/base64 runs).
 */
export declare function redactQuery(query: string): string;
/**
 * One JSON line per call: time, team, tool, query, outcome.
 * Never logs the raw API key (only a short hash) or any document content;
 * `meta` must only carry counts and ids of documents the caller was allowed to see.
 */
export declare function logCall(params: {
    apiKey?: string;
    tool: string;
    query: string;
    outcome: AuditOutcome;
    meta?: Record<string, unknown>;
}): void;
