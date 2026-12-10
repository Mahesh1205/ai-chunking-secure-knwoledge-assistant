import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { getSettings } from "../src/config.js";
import { embedText } from "../src/retrieval/embeddings.js";
import { loadReranker, rerankerEnabled } from "../src/retrieval/reranker.js";
/**
 * Copy the embedding and reranker models into ./models so the Docker image can
 * load them offline. Downloads them into the Transformers.js cache first if needed.
 */
async function main() {
    delete process.env.MODELS_DIR;
    const s = getSettings();
    await embedText(s.embeddingModel, "warm up");
    if (rerankerEnabled(s.rerankerModel))
        await loadReranker(s.rerankerModel);
    const cache = path.resolve("node_modules/@huggingface/transformers/.cache");
    const out = path.resolve("models");
    for (const id of [s.embeddingModel, s.rerankerModel].filter(rerankerEnabled)) {
        const src = path.join(cache, id);
        if (!existsSync(src))
            throw new Error(`Model not in cache: ${src}`);
        mkdirSync(path.dirname(path.join(out, id)), { recursive: true });
        cpSync(src, path.join(out, id), { recursive: true });
        console.log(`Copied ${id} -> models/${id}`);
    }
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
