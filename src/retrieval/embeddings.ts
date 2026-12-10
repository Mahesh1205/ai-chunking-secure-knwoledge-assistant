import { configureHfEnv } from "./hf-env.js";
type EmbedPipeline = (
  text: string,
  options?: { pooling?: string; normalize?: boolean },
) => Promise<{ data: ArrayLike<number> }>;

let pipelinePromise: Promise<EmbedPipeline> | null = null;
let loadedModel = "";

export async function getEmbeddingPipeline(modelId: string): Promise<EmbedPipeline> {
  if (pipelinePromise && loadedModel === modelId) {
    return pipelinePromise;
  }
  loadedModel = modelId;
  pipelinePromise = (async () => {
    const { pipeline, env } = await import("@huggingface/transformers");
    configureHfEnv(env);
    const p = await pipeline("feature-extraction", modelId, { dtype: "fp32" });
    return p as EmbedPipeline;
  })();
  return pipelinePromise;
}

export async function embedText(modelId: string, text: string): Promise<number[]> {
  const pipe = await getEmbeddingPipeline(modelId);
  const out = await pipe(text, { pooling: "mean", normalize: true });
  return Array.from(out.data as Float32Array);
}

export async function embedTexts(modelId: string, texts: string[]): Promise<number[][]> {
  const results: number[][] = [];
  for (const text of texts) {
    results.push(await embedText(modelId, text));
  }
  return results;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom === 0 ? 0 : dot / denom;
}

export function lexicalOverlap(query: string, text: string): number {
  const terms = new Set(
    query
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 2),
  );
  if (terms.size === 0) return 0;
  const words = text.toLowerCase().split(/\W+/);
  let hits = 0;
  for (const w of words) {
    if (terms.has(w)) hits++;
  }
  return Math.min(hits / terms.size, 1);
}
