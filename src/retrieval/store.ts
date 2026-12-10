import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getSettings, resolveConfigPath } from "../config.js";
import type {
  IndexedChunk,
  ListSourcesItem,
  RetrievedSection,
  SearchResult,
  SectionChunk,
} from "../models.js";
import {
  cosineSimilarity,
  embedText,
  embedTexts,
  lexicalOverlap,
} from "./embeddings.js";
import { rerankScores } from "./reranker.js";

type IndexFile = {
  model: string;
  chunks: IndexedChunk[];
};

let memoryIndex: IndexFile | null = null;

function indexPath(): string {
  return resolveConfigPath(getSettings().indexPath);
}

function loadIndexFromDisk(): IndexFile {
  const p = indexPath();
  try {
    return JSON.parse(readFileSync(p, "utf-8")) as IndexFile;
  } catch {
    return { model: getSettings().embeddingModel, chunks: [] };
  }
}

export function getIndex(): IndexFile {
  memoryIndex ??= loadIndexFromDisk();
  return memoryIndex;
}

export function resetIndex(): void {
  memoryIndex = { model: getSettings().embeddingModel, chunks: [] };
}

/** Drop the in-memory copy so the next read loads from INDEX_PATH (tests, re-ingest). */
export function reloadIndex(): void {
  memoryIndex = null;
}

/** Text used for embedding and reranking: title and section path give the model context. */
export function passageText(c: Pick<SectionChunk, "documentTitle" | "sectionPath" | "text">): string {
  return `${c.documentTitle} > ${c.sectionPath}\n${c.text}`;
}

export async function upsertChunks(chunks: SectionChunk[]): Promise<number> {
  if (!chunks.length) return 0;
  const model = getSettings().embeddingModel;
  const embeddings = await embedTexts(model, chunks.map(passageText));
  const indexed: IndexedChunk[] = chunks.map((c, i) => ({
    ...c,
    embedding: embeddings[i]!,
  }));
  memoryIndex = { model, chunks: indexed };
  const p = indexPath();
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(memoryIndex));
  return chunks.length;
}

function firstStageScore(cosine: number, query: string, text: string): number {
  return 0.75 * cosine + 0.25 * lexicalOverlap(query, text);
}

function toResult(chunk: IndexedChunk, score: number, retrievalScore: number): RetrievedSection {
  return {
    chunkId: chunk.chunkId,
    documentId: chunk.documentId,
    documentTitle: chunk.documentTitle,
    sectionPath: chunk.sectionPath,
    version: chunk.version,
    effectiveDate: chunk.effectiveDate,
    snippet: chunk.text.slice(0, 500),
    score,
    retrievalScore,
    text: chunk.text,
  };
}

/**
 * Two-stage retrieval over chunks the caller may see (ACL filter runs first):
 *  1. bi-encoder cosine + lexical overlap -> top RETRIEVAL_TOP_K candidates
 *  2. cross-encoder rerank -> top `topK`; `score` is the reranker score in [0, 1]
 * Without a reranker, `score` falls back to the first-stage score.
 */
export async function searchSections(
  query: string,
  allowedTeams: Set<string>,
  topK?: number,
): Promise<RetrievedSection[]> {
  const idx = getIndex();
  if (!idx.chunks.length || !allowedTeams.size || !query.trim()) return [];

  const queryEmb = await embedText(idx.model, query);
  const { retrievalTopK, rerankTopK, rerankerModel } = getSettings();
  const limit = topK ?? rerankTopK;

  const candidates = idx.chunks
    .filter((c) => allowedTeams.has(c.team))
    .map((c) => {
      const cosine = cosineSimilarity(queryEmb, c.embedding);
      return { chunk: c, first: firstStageScore(cosine, query, c.text) };
    })
    .sort((a, b) => b.first - a.first)
    .slice(0, Math.max(retrievalTopK, limit));

  const scores = await rerankScores(
    rerankerModel,
    query,
    candidates.map((c) => passageText(c.chunk)),
  );

  const ranked = candidates.map((c, i) => ({
    ...c,
    final: scores ? scores[i]! : c.first,
  }));
  ranked.sort((a, b) => b.final - a.final);
  return ranked.slice(0, limit).map((r) => toResult(r.chunk, r.final, r.first));
}

/** Public search result (MCP): snippet only, no full section text. */
export async function search(
  query: string,
  allowedTeams: Set<string>,
  topK?: number,
): Promise<SearchResult[]> {
  const results = await searchSections(query, allowedTeams, topK);
  return results.map(({ text: _text, ...rest }) => rest);
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Resolve `doc_id::section-slug` (chunk id) or `doc_id/section-slug` to a chunk.
 * Only chunks the caller may see are considered, and matching is exact, so a
 * restricted chunk can neither be returned nor shadow a permitted one.
 */
export function resolveChunkRef(ref: string, allowedTeams: Set<string>): IndexedChunk | undefined {
  const trimmed = ref.trim();
  if (!trimmed) return undefined;
  const visible = getIndex().chunks.filter((c) => allowedTeams.has(c.team));

  const direct = visible.find((c) => c.chunkId === trimmed);
  if (direct) return direct;

  const sep = trimmed.includes("::") ? "::" : trimmed.includes("/") ? "/" : null;
  if (!sep) return undefined;
  const at = trimmed.indexOf(sep);
  const docId = trimmed.slice(0, at);
  const section = slugify(trimmed.slice(at + sep.length));
  if (!docId || !section) return undefined;
  return visible.find(
    (c) =>
      c.documentId === docId &&
      (c.chunkId === `${docId}::${section}` || slugify(c.sectionPath) === section),
  );
}

export function getSection(chunkRef: string, allowedTeams: Set<string>): SearchResult | null {
  const chunk = resolveChunkRef(chunkRef, allowedTeams);
  if (!chunk) return null;
  return {
    chunkId: chunk.chunkId,
    documentId: chunk.documentId,
    documentTitle: chunk.documentTitle,
    sectionPath: chunk.sectionPath,
    version: chunk.version,
    effectiveDate: chunk.effectiveDate,
    snippet: chunk.text,
    score: 1,
  };
}

export function listSources(allowedTeams: Set<string>): ListSourcesItem[] {
  const byDoc = new Map<string, ListSourcesItem>();
  for (const c of getIndex().chunks) {
    if (!allowedTeams.has(c.team)) continue;
    const existing = byDoc.get(c.documentId);
    if (!existing) {
      byDoc.set(c.documentId, {
        documentId: c.documentId,
        documentTitle: c.documentTitle,
        team: c.team,
        version: c.version,
        effectiveDate: c.effectiveDate,
        sectionCount: 1,
      });
    } else {
      existing.sectionCount += 1;
    }
  }
  return [...byDoc.values()].sort((a, b) => a.documentTitle.localeCompare(b.documentTitle));
}
