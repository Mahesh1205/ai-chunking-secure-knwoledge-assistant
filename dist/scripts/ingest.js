import { getSettings, resolveConfigPath } from "../src/config.js";
import { loadAllDocuments } from "../src/ingestion/splitter.js";
import { readdirSync } from "node:fs";
import path from "node:path";
import { supersededFiles } from "../src/ingestion/version.js";
import { loadReranker, rerankerEnabled } from "../src/retrieval/reranker.js";
import { resetIndex, upsertChunks } from "../src/retrieval/store.js";
function walkMd(dir, acc = []) {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
        if (ent.name.startsWith(".") || ent.name.startsWith("_"))
            continue;
        const full = path.join(dir, ent.name);
        if (ent.isDirectory())
            walkMd(full, acc);
        else if (/\.md$/i.test(ent.name) && !ent.name.endsWith("README.md"))
            acc.push(full);
    }
    return acc;
}
async function main() {
    const settings = getSettings();
    const dir = resolveConfigPath(settings.documentsDir);
    const paths = walkMd(dir);
    const { kept, dropped } = supersededFiles(paths);
    if (dropped.length) {
        console.log(`Superseded (not indexed): ${dropped.map((p) => path.basename(p)).join(", ")}`);
    }
    console.log(`Indexing: ${kept.map((p) => path.basename(p)).join(", ")}`);
    const chunks = loadAllDocuments(dir);
    if (!chunks.length) {
        console.error(`No documents found under ${dir}`);
        process.exit(1);
    }
    resetIndex();
    const count = await upsertChunks(chunks);
    console.log(`Ingested ${count} sections from ${kept.length} file(s) (CHUNK_HEADING_LEVEL=${settings.chunkHeadingLevel})`);
    // Download/cache the reranker now so the first query (or the Docker image) does not have to.
    if (rerankerEnabled(settings.rerankerModel)) {
        const rr = await loadReranker(settings.rerankerModel);
        console.log(rr ? `Reranker ready: ${settings.rerankerModel}` : "Reranker unavailable; using first-stage scores");
    }
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
