import { configureHfEnv } from "./hf-env.js";
/**
 * Second-stage reranker: a cross-encoder scores each (query, passage) pair jointly.
 * Scores are sigmoid(logit) in [0, 1] and double as the relevance signal for refusals.
 */
type Tokenizer = (
  text: string[],
  options: { text_pair: string[]; padding: boolean; truncation: boolean },
) => unknown;
type Model = (inputs: unknown) => Promise<{ logits: { tolist(): number[][] } }>;

let loaderPromise: Promise<{ tokenizer: Tokenizer; model: Model } | null> | null = null;
let loadedModel = "";

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

export function rerankerEnabled(modelId: string): boolean {
  return Boolean(modelId) && modelId.toLowerCase() !== "none";
}

export async function loadReranker(modelId: string) {
  if (!rerankerEnabled(modelId)) return null;
  if (loaderPromise && loadedModel === modelId) return loaderPromise;
  loadedModel = modelId;
  loaderPromise = (async () => {
    try {
      const { AutoTokenizer, AutoModelForSequenceClassification, env } = await import(
        "@huggingface/transformers"
      );
      configureHfEnv(env);
      const tokenizer = (await AutoTokenizer.from_pretrained(modelId)) as unknown as Tokenizer;
      const model = (await AutoModelForSequenceClassification.from_pretrained(modelId, {
        dtype: "fp32",
      })) as unknown as Model;
      return { tokenizer, model };
    } catch (err) {
      console.error(
        JSON.stringify({
          event: "reranker_unavailable",
          model: modelId,
          error: err instanceof Error ? err.message : String(err),
        }),
      );
      return null;
    }
  })();
  return loaderPromise;
}

/** Returns one score per passage, or null when the reranker is disabled/unavailable. */
export async function rerankScores(
  modelId: string,
  query: string,
  passages: string[],
): Promise<number[] | null> {
  if (!passages.length) return [];
  const rr = await loadReranker(modelId);
  if (!rr) return null;
  const inputs = rr.tokenizer(new Array(passages.length).fill(query), {
    text_pair: passages,
    padding: true,
    truncation: true,
  });
  const { logits } = await rr.model(inputs);
  return logits.tolist().map((row) => sigmoid(row[0]!));
}
