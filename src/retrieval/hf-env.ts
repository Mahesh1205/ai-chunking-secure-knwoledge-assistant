import { existsSync } from "node:fs";
import path from "node:path";
import { getSettings } from "../config.js";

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
export function configureHfEnv(env: HfEnv): void {
  env.allowLocalModels = true;
  env.useBrowserCache = false;
  const dir = getSettings().modelsDir;
  if (dir) {
    const abs = path.resolve(dir);
    if (!existsSync(abs)) {
      throw new Error(`MODELS_DIR does not exist: ${abs} (run npm run models:sync)`);
    }
    env.localModelPath = `${abs}${path.sep}`;
    env.allowRemoteModels = false;
  }
}
