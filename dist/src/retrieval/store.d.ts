import type { IndexedChunk, ListSourcesItem, RetrievedSection, SearchResult, SectionChunk } from "../models.js";
type IndexFile = {
    model: string;
    chunks: IndexedChunk[];
};
export declare function getIndex(): IndexFile;
export declare function resetIndex(): void;
/** Drop the in-memory copy so the next read loads from INDEX_PATH (tests, re-ingest). */
export declare function reloadIndex(): void;
/** Text used for embedding and reranking: title and section path give the model context. */
export declare function passageText(c: Pick<SectionChunk, "documentTitle" | "sectionPath" | "text">): string;
export declare function upsertChunks(chunks: SectionChunk[]): Promise<number>;
/**
 * Two-stage retrieval over chunks the caller may see (ACL filter runs first):
 *  1. bi-encoder cosine + lexical overlap -> top RETRIEVAL_TOP_K candidates
 *  2. cross-encoder rerank -> top `topK`; `score` is the reranker score in [0, 1]
 * Without a reranker, `score` falls back to the first-stage score.
 */
export declare function searchSections(query: string, allowedTeams: Set<string>, topK?: number): Promise<RetrievedSection[]>;
/** Public search result (MCP): snippet only, no full section text. */
export declare function search(query: string, allowedTeams: Set<string>, topK?: number): Promise<SearchResult[]>;
/**
 * Resolve `doc_id::section-slug` (chunk id) or `doc_id/section-slug` to a chunk.
 * Only chunks the caller may see are considered, and matching is exact, so a
 * restricted chunk can neither be returned nor shadow a permitted one.
 */
export declare function resolveChunkRef(ref: string, allowedTeams: Set<string>): IndexedChunk | undefined;
export declare function getSection(chunkRef: string, allowedTeams: Set<string>): SearchResult | null;
export declare function listSources(allowedTeams: Set<string>): ListSourcesItem[];
export {};
