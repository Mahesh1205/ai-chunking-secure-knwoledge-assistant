import { hashForLog, knownApiKeys, resolveTeamFromApiKey } from "./auth.js";
import type { Outcome } from "./models.js";

export type AuditOutcome = Outcome | "unauthorized" | "bad_request";

const MAX_QUERY_CHARS = 500;

/**
 * Remove anything that looks like a credential before the query is logged:
 * configured API keys, plus long opaque tokens (sk-..., hex/base64 runs).
 */
export function redactQuery(query: string): string {
  let q = query;
  for (const key of knownApiKeys()) {
    if (key) q = q.split(key).join("[REDACTED_KEY]");
  }
  q = q
    .replace(/\b(sk|pk|api|key|token)[-_][A-Za-z0-9_-]{8,}\b/gi, "[REDACTED_KEY]")
    .replace(/\b[A-Za-z0-9+/_-]{32,}={0,2}/g, "[REDACTED_TOKEN]");
  return q.length > MAX_QUERY_CHARS ? `${q.slice(0, MAX_QUERY_CHARS)}…` : q;
}

/**
 * One JSON line per call: time, team, tool, query, outcome.
 * Never logs the raw API key (only a short hash) or any document content;
 * `meta` must only carry counts and ids of documents the caller was allowed to see.
 */
export function logCall(params: {
  apiKey?: string;
  tool: string;
  query: string;
  outcome: AuditOutcome;
  meta?: Record<string, unknown>;
}): void {
  let team = "unknown";
  if (params.apiKey) {
    try {
      team = resolveTeamFromApiKey(params.apiKey);
    } catch {
      /* invalid key: team stays unknown */
    }
  }
  const record = {
    event: "knowledge_call",
    timestamp: new Date().toISOString(),
    team,
    tool: params.tool,
    query: redactQuery(params.query),
    queryHash: hashForLog(params.query),
    apiKeyHash: params.apiKey ? hashForLog(params.apiKey) : null,
    outcome: params.outcome,
    meta: params.meta ?? {},
  };
  // stderr: stdout is the protocol channel for the MCP stdio server.
  process.stderr.write(`${JSON.stringify(record)}\n`);
}
