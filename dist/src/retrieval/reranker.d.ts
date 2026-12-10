/**
 * Second-stage reranker: a cross-encoder scores each (query, passage) pair jointly.
 * Scores are sigmoid(logit) in [0, 1] and double as the relevance signal for refusals.
 */
type Tokenizer = (text: string[], options: {
    text_pair: string[];
    padding: boolean;
    truncation: boolean;
}) => unknown;
type Model = (inputs: unknown) => Promise<{
    logits: {
        tolist(): number[][];
    };
}>;
export declare function rerankerEnabled(modelId: string): boolean;
export declare function loadReranker(modelId: string): Promise<{
    tokenizer: Tokenizer;
    model: Model;
} | null>;
/** Returns one score per passage, or null when the reranker is disabled/unavailable. */
export declare function rerankScores(modelId: string, query: string, passages: string[]): Promise<number[] | null>;
export {};
