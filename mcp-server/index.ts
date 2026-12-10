#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { logCall } from "../src/audit.js";
import { resolveTeamFromApiKey } from "../src/auth.js";
import {
  getDocumentSection,
  listSources,
  searchKnowledge,
} from "../src/services/knowledge.js";

/** The team comes from the session's API key, never from tool arguments. */
function apiKeyFromEnv(): string {
  const key = process.env.SKA_API_KEY ?? "";
  if (!key) {
    throw new Error("Set SKA_API_KEY for the MCP session (team is derived server-side).");
  }
  resolveTeamFromApiKey(key);
  return key;
}

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

const NOT_FOUND = JSON.stringify({ error: "not_found" });

function text(value: unknown): ToolResult {
  return { content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }] };
}

/** Wraps a tool so every call is audited, including auth failures and errors. */
async function audited(
  tool: string,
  query: string,
  run: (apiKey: string) => Promise<{ result: ToolResult; found: boolean; meta?: Record<string, unknown> }>,
): Promise<ToolResult> {
  const rawKey = process.env.SKA_API_KEY;
  let apiKey: string;
  try {
    apiKey = apiKeyFromEnv();
  } catch {
    logCall({ apiKey: rawKey, tool, query, outcome: "unauthorized" });
    return { ...text({ error: "unauthorized" }), isError: true };
  }
  try {
    const { result, found, meta } = await run(apiKey);
    logCall({ apiKey, tool, query, outcome: found ? "answered" : "not_found", meta });
    return result;
  } catch (err) {
    logCall({ apiKey, tool, query, outcome: "error" });
    process.stderr.write(`${tool} failed: ${err instanceof Error ? err.message : String(err)}\n`);
    return { ...text({ error: "internal_error" }), isError: true };
  }
}

const server = new McpServer({
  name: "Secure Knowledge Assistant",
  version: "0.3.0",
});

server.tool(
  "search_knowledge",
  "Search company documents visible to the caller's team. Returns ranked sections with document, " +
    "section, version and date for citation. The team comes from the API key, not the query.",
  {
    query: z.string().min(1).max(4000),
    top_k: z.number().int().min(1).max(20).optional(),
  },
  async ({ query, top_k }) =>
    audited("search_knowledge", query, async (apiKey) => {
      const results = await searchKnowledge(apiKey, query, top_k ?? 5);
      return {
        result: text(results),
        found: results.length > 0,
        meta: { hits: results.length, docIds: results.map((r) => r.documentId) },
      };
    }),
);

server.tool(
  "get_document_section",
  "Fetch the full text of one section by chunk id (`doc_id::section-slug`, from search results) or " +
    "`doc_id/section-slug`. Restricted and missing sections both return not_found.",
  { chunk_id: z.string().min(1).max(500) },
  async ({ chunk_id }) =>
    audited("get_document_section", chunk_id, async (apiKey) => {
      const section = getDocumentSection(apiKey, chunk_id);
      return {
        result: text(section ?? NOT_FOUND),
        found: section !== null,
        meta: section ? { docId: section.documentId } : {},
      };
    }),
);

server.tool("list_sources", "List the documents visible to the caller's team.", {}, async () =>
  audited("list_sources", "", async (apiKey) => {
    const sources = listSources(apiKey);
    return { result: text(sources), found: sources.length > 0, meta: { count: sources.length } };
  }),
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
