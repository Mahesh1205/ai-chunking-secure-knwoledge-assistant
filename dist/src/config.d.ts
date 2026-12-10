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
export declare function resetSettingsCache(): void;
export declare function getSettings(): Settings;
export declare function loadApiKeyMap(configPath: string): Record<string, string>;
export declare function loadTeamAllowedTags(configPath: string): Record<string, string[]>;
export declare function resolveConfigPath(p: string): string;
