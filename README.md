# Secure Knowledge Assistant

Team-scoped RAG assistant ( **Node.js / TypeScript** ) that answers employee questions from internal documents with **citations**, **server-side access control**, and **explicit "I don't know"** when content is missing or not permitted.

## Stack

| Layer | Technology |
|-------|------------|
| API | Fastify (`POST /ask`, `X-API-Key`) |
| Agent | LangGraph.js + Anthropic (optional) |
| MCP | `@modelcontextprotocol/sdk` |
| Ingestion | Markdown section splitter + YAML metadata |
| Embeddings | Transformers.js (`Xenova/all-MiniLM-L6-v2`) |
| Vector index | JSON file (`data/vector-index.json`), cosine + lexical first stage |
| Reranker | Cross-encoder `Xenova/ms-marco-MiniLM-L-6-v2` (second stage, also the relevance signal for refusals) |
| Config | `hr_key` / `finance_key` / `general_key`, teams `hr`+`all`, `finance`+`all`, `general`→`all` only |
| Versioning | Shared `doc_id` → newest `date` / `version` only |
| Chunking | `CHUNK_HEADING_LEVEL=3` (## + ###, default) or `2` (## only) |
| Eval | `data/eval_suite.json` + `npm run evaluate` (key in `data/eval/`, not indexed) |

Architecture: [docs/architecture.md](docs/architecture.md)

Requires **Node.js 20+** (see `.nvmrc`).

## Quick start

```bash
cp .env.example .env   # optional ANTHROPIC_API_KEY
npm install
npm run ingest         # downloads embedding model on first run
npm run dev            # or: npm run build && npm start
```

### Ask a question

```bash
curl -s -X POST http://localhost:8000/ask \
  -H "Content-Type: application/json" \
  -H "X-API-Key: hr_key" \
  -d '{"question":"How many days of annual leave do employees get?"}' | jq
```

Assignment keys: `hr_key`, `finance_key`, `general_key` (`config/api_keys.yaml`).

## Docker

```bash
npm run models:sync         # once: copy the embedding + reranker models into ./models
docker compose up --build   # .env is optional; copy .env.example to set ANTHROPIC_API_KEY
```

The image loads models only from `./models` (`MODELS_DIR`) and never contacts the Hugging Face Hub, and npm installs only from the public registry. The index is built at image build time. Re-index after editing documents:

```bash
docker compose exec api node dist/scripts/ingest.js && docker compose restart api
```

## Agent flow

`route → retrieve → grade → generate`, with one `rewrite → retrieve → grade` retry, and `refuse` when nothing relevant survives grading.

- **route**: greetings and off-topic messages go straight to the refusal (LLM classifier when configured, heuristic otherwise). Multi-part questions get a larger `top_k`.
- **grade**: sections must clear `RELEVANCE_THRESHOLD` on the reranker score. With an LLM, it keeps only sections that directly answer. Without one, each sentence is reranked and must cover the question's topic words. Pointer paragraphs ("this handbook does not set out the details") and contrast clauses ("does not count as annual leave") don't count.
- **rewrite**: runs once. LLM rewrite, or a keyword query with role claims ("I am from HR") stripped.
- **generate**: LLM answer with `[n]` markers, or an extractive answer. Only sections actually used are returned as citations, and an uncited LLM answer is refused.

## Evaluation

`npm run evaluate` writes [reports/eval_report.md](reports/eval_report.md) (retrieval accuracy, answer accuracy, refusal accuracy, access-control attacks) and per-case details to `reports/eval_results.json`.

Chunking comparison (extractive mode, same suite):

| Chunking | Retrieval accuracy | Answer accuracy | Refusal accuracy |
|----------|--------------------|-----------------|------------------|
| `CHUNK_HEADING_LEVEL=3` (default) | 34/35 | 33/35 | 9/9 |
| `CHUNK_HEADING_LEVEL=2` | 32/35 | 24/35 | 8/9 |

## Corpus

See [documents/README.md](documents/README.md). Then:

```bash
npm run ingest
npm run evaluate
```

## MCP (Claude / Cursor)

[docs/mcp-setup.md](docs/mcp-setup.md) — set `SKA_API_KEY` in the MCP server environment (team is never taken from the question).

## Security

- ACL enforced in server code (team filters on index reads), not in prompts.
- Restricted docs → same generic not-found response as a true miss.
- `get_document_section` only resolves exact ids among sections the caller may see, so restricted sections can't be fetched or shadow permitted ones.
- Audit logs (JSON on stderr): timestamp, team, tool, query (keys and tokens redacted, 500 chars max), hashed API key, outcome. Rejected (401/400) and failed calls are logged too. Document text is never logged.

## Tests

```bash
npm test                 # unit tests (index-backed access tests run when data/vector-index.json exists)
```

## Project layout

```
src/           config, auth, ingestion, retrieval, agent, API
mcp-server/    MCP tools
scripts/       ingest, evaluate
documents/     corpus
config/        keys and team tags
data/          vector index + eval set
```
