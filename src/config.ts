import { readFileSync } from "node:fs";
import path from "node:path";
import { config as loadEnv } from "dotenv";
import yaml from "yaml";

loadEnv();

export type Settings = {
  anthropicApiKey: string;
  embeddingModel: string;
  /** Folder of pre-downloaded models; when set, models are never fetched from the Hub. */
  modelsDir: string;
  documentsDir: string;
  indexPath: string;
  apiKeysConfig: string;
  teamsConfig: string;
  host: string;
  port: number;
  retrievalTopK: number;
  rerankTopK: number;
  /** Cross-encoder model id, or "none" to disable the second stage. */
  rerankerModel: string;
  /** Minimum reranker score for a section to count as relevant evidence. */
  relevanceThreshold: number;
  anthropicModel: string;
  /** 2 = split on ## only (handbook chapters); 3 = ## and ### (handbook subsections) */
  chunkHeadingLevel: "2" | "3";
};

let settingsCache: Settings | null = null;

export function resetSettingsCache(): void {
  settingsCache = null;
}

export function getSettings(): Settings {
  if (settingsCache) return settingsCache;
  settingsCache = {
    anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? "",
    embeddingModel: process.env.EMBEDDING_MODEL ?? "Xenova/all-MiniLM-L6-v2",
    modelsDir: process.env.MODELS_DIR ?? "",
    documentsDir: process.env.DOCUMENTS_DIR ?? "./documents",
    indexPath: process.env.INDEX_PATH ?? "./data/vector-index.json",
    apiKeysConfig: process.env.API_KEYS_CONFIG ?? "./config/api_keys.yaml",
    teamsConfig: process.env.TEAMS_CONFIG ?? "./config/teams.yaml",
    host: process.env.HOST ?? "0.0.0.0",
    port: Number(process.env.PORT ?? 8000),
    retrievalTopK: Number(process.env.RETRIEVAL_TOP_K ?? 20),
    rerankTopK: Number(process.env.RERANK_TOP_K ?? 5),
    rerankerModel: process.env.RERANKER_MODEL ?? "Xenova/ms-marco-MiniLM-L-6-v2",
    relevanceThreshold: Number(process.env.RELEVANCE_THRESHOLD ?? 0.5),
    anthropicModel: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-20250514",
    chunkHeadingLevel: process.env.CHUNK_HEADING_LEVEL === "2" ? "2" : "3",
  };
  return settingsCache;
}

export function loadApiKeyMap(configPath: string): Record<string, string> {
  const raw = readFileSync(configPath, "utf-8");
  const data = yaml.parse(raw) as { keys?: Record<string, string> };
  return data.keys ?? {};
}

export function loadTeamAllowedTags(configPath: string): Record<string, string[]> {
  const raw = readFileSync(configPath, "utf-8");
  const data = yaml.parse(raw) as { teams?: Record<string, { allowed_tags?: string[] }> };
  const teams = data.teams ?? {};
  const out: Record<string, string[]> = {};
  for (const [name, cfg] of Object.entries(teams)) {
    out[name] = cfg.allowed_tags ?? [];
  }
  return out;
}

export function resolveConfigPath(p: string): string {
  return path.isAbsolute(p) ? p : path.resolve(process.cwd(), p);
}
