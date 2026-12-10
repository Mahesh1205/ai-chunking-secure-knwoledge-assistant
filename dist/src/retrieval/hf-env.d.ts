type HfEnv = {
    allowLocalModels: boolean;
    allowRemoteModels: boolean;
    useBrowserCache: boolean;
    localModelPath: string;
};
/**
 * Shared Transformers.js settings. When MODELS_DIR points at a folder of
 * pre-downloaded models (as in the Docker image), load only from there and
 * never download from the Hugging Face Hub.
 */
export declare function configureHfEnv(env: HfEnv): void;
export {};
