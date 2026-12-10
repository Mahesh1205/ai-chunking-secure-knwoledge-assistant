/**
 * Deterministic helpers used by the agent when no LLM is configured, and as
 * pre-filters when one is: sentence extraction, deferral detection, keyword rewrite.
 */
export declare function contentWords(text: string): string[];
/** Strip claims about the caller ("I am from HR", "as an admin") and filler; keep topic words. */
export declare function keywordQuery(question: string): string;
/** Questions with no searchable content (greetings, empty, punctuation). */
export declare function isOutOfScopeHeuristic(question: string): boolean;
/** Split "How much X, and when must I Y?" into its parts (the whole question is always included). */
export declare function questionParts(question: string): string[];
/** Multi-part questions ("X, and how early must I ask?") get more context. */
export declare function isMultiPart(question: string): boolean;
export declare function isDeferral(sentence: string): boolean;
export declare function stemmedTerms(text: string): Set<string>;
export declare function stripContrastClauses(sentence: string): string;
/**
 * Share of the question's topic words a sentence covers, ignoring words that
 * only appear inside a contrast clause.
 */
export declare function topicCoverage(question: string, sentence: string): number;
export type Sentence = {
    text: string;
    paragraph: number;
    position: number;
};
/** Split a section into sentences, skipping headings; keeps paragraph order for context. */
/**
 * Split a section into sentences, skipping headings. Paragraphs are separated by
 * blank lines and headings; each table row and each FAQ entry is its own paragraph.
 * FAQ lines ("**Question?** Answer.") stay whole; bare questions are dropped.
 */
export declare function splitSentences(sectionText: string): Sentence[];
