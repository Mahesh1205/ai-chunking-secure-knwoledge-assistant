import { NOT_FOUND_MESSAGE } from "../constants.js";
import type { ListSourcesItem, RetrievedSection, SearchResult } from "../models.js";
export { NOT_FOUND_MESSAGE };
export declare function searchKnowledge(apiKey: string, query: string, topK?: number): Promise<SearchResult[]>;
/** Same ACL as searchKnowledge, but includes full section text (agent use only). */
export declare function searchKnowledgeSections(apiKey: string, query: string, topK?: number): Promise<RetrievedSection[]>;
export declare function getDocumentSection(apiKey: string, chunkId: string): SearchResult | null;
export declare function listSources(apiKey: string): ListSourcesItem[];
/** Sections whose reranker score clears the relevance threshold. */
export declare function relevantResults<T extends SearchResult>(results: T[], minScore?: number): T[];
export declare function resultsAreRelevant(results: SearchResult[], minScore?: number): boolean;
