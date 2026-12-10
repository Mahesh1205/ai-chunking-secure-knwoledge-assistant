type EmbedPipeline = (text: string, options?: {
    pooling?: string;
    normalize?: boolean;
}) => Promise<{
    data: ArrayLike<number>;
}>;
export declare function getEmbeddingPipeline(modelId: string): Promise<EmbedPipeline>;
export declare function embedText(modelId: string, text: string): Promise<number[]>;
export declare function embedTexts(modelId: string, texts: string[]): Promise<number[][]>;
export declare function cosineSimilarity(a: number[], b: number[]): number;
export declare function lexicalOverlap(query: string, text: string): number;
export {};
