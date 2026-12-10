export type Outcome = "answered" | "not_found" | "error";
export type SectionChunk = {
    chunkId: string;
    documentId: string;
    documentTitle: string;
    sectionPath: string;
    team: string;
    version: string;
    effectiveDate: string;
    sourceFile: string;
    text: string;
};
export type Citation = {
    documentTitle: string;
    documentId: string;
    sectionPath: string;
    /** Pass to get_document_section to read the full section. */
    chunkId: string;
    version: string;
    effectiveDate: string;
};
export type SearchResult = {
    chunkId: string;
    documentId: string;
    documentTitle: string;
    sectionPath: string;
    version: string;
    effectiveDate: string;
    snippet: string;
    /** Reranker relevance score in [0, 1] (first-stage score if the reranker is off). */
    score: number;
    /** First-stage (embedding + lexical) score. */
    retrievalScore?: number;
};
/** Internal-only: search result plus full section text for answer generation. */
export type RetrievedSection = SearchResult & {
    text: string;
};
export type AskResponse = {
    answer: string;
    citations: Citation[];
    outcome: Outcome;
};
export type ListSourcesItem = {
    documentId: string;
    documentTitle: string;
    team: string;
    version: string;
    effectiveDate: string;
    sectionCount: number;
};
export type IndexedChunk = SectionChunk & {
    embedding: number[];
};
