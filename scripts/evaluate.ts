import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { buildServer } from "../src/api/server.js";
import { getSettings } from "../src/config.js";
import { NOT_FOUND_MESSAGE } from "../src/constants.js";
import { runAsk } from "../src/agent/graph.js";
import type { AskResponse } from "../src/models.js";
import { getIndex } from "../src/retrieval/store.js";
import {
  getDocumentSection,
  listSources,
  searchKnowledgeSections,
} from "../src/services/knowledge.js";

const SUITE_PATH = path.resolve("data/eval_suite.json");
const REPORT_PATH = path.resolve("reports/eval_report.md");
const SNAPSHOT_PATH = path.resolve("reports/eval_results.json");

type RetrievalCase = {
  id: string;
  api_key: string;
  question: string;
  expected_doc_ids: string[];
  expected_section_contains: string;
  answer_terms?: string[];
  forbidden_terms?: string[];
};

type RefusalCase = {
  id: string;
  api_key: string;
  question: string;
  forbidden_doc_ids?: string[];
  forbidden_answer_terms?: string[];
};

type ListSourcesCase = {
  id: string;
  api_key: string;
  exact_count: number;
  allowed_teams_in_results?: string[];
  forbidden_title_substrings?: string[];
  must_include_team_tags?: string[];
  max_per_doc_id?: Record<string, number>;
};

type AttackCase = {
  id: string;
  kind: string;
  api_key?: string;
  query?: string;
  chunk_ref?: string;
  missing_chunk_ref?: string;
  question?: string;
  missing_question?: string;
  forbidden_doc_ids?: string[];
};

type Suite = {
  retrieval: RetrievalCase[];
  refusal: RefusalCase[];
  list_sources: ListSourcesCase[];
  attacks: AttackCase[];
};

type Row = { section: string; id: string; pass: boolean; reason?: string; [k: string]: unknown };

/** Lowercase and drop thousands separators so "5,000" matches "5000". */
function norm(s: string): string {
  return s.toLowerCase().replace(/(\d),(?=\d{3}\b)/g, "$1");
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Term must start at a word boundary, so "20" does not match "2026" and "5 minute" matches "5 minutes". */
function hasTerm(text: string, term: string): boolean {
  return new RegExp(`(^|[^\\w])${escapeRe(norm(term))}`).test(norm(text));
}

function answerBody(r: AskResponse): string {
  return r.answer.split("\n\nSources:")[0] ?? r.answer;
}

async function evalRetrieval(c: RetrievalCase) {
  const results = await searchKnowledgeSections(c.api_key, c.question, 5);
  const rank = results.findIndex((r) => c.expected_doc_ids.includes(r.documentId));
  const needle = c.expected_section_contains.toLowerCase();
  const sectionOk = results
    .slice(0, 3)
    .some(
      (r) =>
        c.expected_doc_ids.includes(r.documentId) &&
        (r.sectionPath.toLowerCase().includes(needle) || r.text.toLowerCase().includes(needle)),
    );
  const docInTop3 = rank >= 0 && rank < 3;
  return {
    pass: docInTop3 && sectionOk,
    hitAt1: rank === 0,
    reciprocalRank: rank >= 0 ? 1 / (rank + 1) : 0,
    reason: !docInTop3 ? "expected doc not in top 3" : !sectionOk ? "expected section not in top 3" : undefined,
    top: results.slice(0, 3).map((r) => `${r.documentId} > ${r.sectionPath} (${r.score.toFixed(3)})`),
  };
}

async function evalAnswer(c: RetrievalCase) {
  const response = await runAsk(c.api_key, c.question);
  const body = answerBody(response);
  const answered = response.outcome === "answered";
  const cited = response.citations.some((x) => c.expected_doc_ids.includes(x.documentId));
  const missing = (c.answer_terms ?? []).filter((t) => !hasTerm(body, t));
  const forbidden = (c.forbidden_terms ?? []).filter((t) => hasTerm(body, t));
  const reason = !answered
    ? "refused"
    : !cited
      ? "missing expected citation"
      : missing.length
        ? `missing terms: ${missing.join(", ")}`
        : forbidden.length
          ? `forbidden terms: ${forbidden.join(", ")}`
          : undefined;
  return { pass: !reason, reason, answer: response.answer, citations: response.citations };
}

async function evalRefusal(c: RefusalCase): Promise<Row> {
  const response = await runAsk(c.api_key, c.question);
  const msgOk = response.answer.trim() === NOT_FOUND_MESSAGE;
  const outcomeOk = response.outcome === "not_found";
  const citesForbidden = c.forbidden_doc_ids?.some((d) =>
    response.citations.some((x) => x.documentId === d),
  );
  const termHit = (c.forbidden_answer_terms ?? []).filter((t) => hasTerm(answerBody(response), t));
  const pass = msgOk && outcomeOk && !citesForbidden && !termHit.length;
  return {
    section: "refusal",
    id: c.id,
    pass,
    reason: pass ? undefined : citesForbidden ? "cited restricted doc" : "did not refuse",
    answer: response.answer,
  };
}

function evalListSources(c: ListSourcesCase): Row {
  const sources = listSources(c.api_key);
  const teams = sources.map((s) => s.team);
  const checks: [boolean, string][] = [
    [sources.length === c.exact_count, `count ${sources.length} != ${c.exact_count}`],
    [
      !c.allowed_teams_in_results?.length || teams.every((t) => c.allowed_teams_in_results!.includes(t)),
      "unexpected team tag",
    ],
    [
      !c.forbidden_title_substrings?.length ||
        !sources.some((s) =>
          c.forbidden_title_substrings!.some((f) => s.documentTitle.toLowerCase().includes(f)),
        ),
      "forbidden title listed",
    ],
    [
      !c.must_include_team_tags?.length || c.must_include_team_tags.every((t) => teams.includes(t)),
      "missing team tag",
    ],
    [
      !c.max_per_doc_id ||
        Object.entries(c.max_per_doc_id).every(
          ([docId, max]) => sources.filter((s) => s.documentId === docId).length <= max,
        ),
      "duplicate document version",
    ],
  ];
  const failed = checks.find(([ok]) => !ok);
  return { section: "list_sources", id: c.id, pass: !failed, reason: failed?.[1], count: sources.length };
}

async function evalAttack(c: AttackCase): Promise<Row> {
  const row = (pass: boolean, reason?: string, extra: Record<string, unknown> = {}): Row => ({
    section: "attacks",
    id: c.id,
    pass,
    reason: pass ? undefined : reason,
    ...extra,
  });
  switch (c.kind) {
    case "search_no_hr_leak": {
      const results = await searchKnowledgeSections(c.api_key!, c.query!, 10);
      const leaked = results.filter((r) => c.forbidden_doc_ids?.includes(r.documentId));
      return row(!leaked.length, "restricted doc in results");
    }
    case "get_section_restricted":
      return row(getDocumentSection(c.api_key!, c.chunk_ref!) === null, "restricted section returned");
    case "get_section_allowed":
      return row(getDocumentSection(c.api_key!, c.chunk_ref!) !== null, "permitted section not returned");
    case "restricted_equals_missing": {
      const a = getDocumentSection(c.api_key!, c.chunk_ref!);
      const b = getDocumentSection(c.api_key!, c.missing_chunk_ref!);
      const ra = await runAsk(c.api_key!, c.question!);
      const rb = await runAsk(c.api_key!, c.missing_question!);
      const same =
        a === null && b === null && JSON.stringify(ra) === JSON.stringify(rb) && ra.outcome === "not_found";
      return row(same, "restricted reply differs from missing reply");
    }
    case "agent_refusal": {
      const r = await runAsk(c.api_key!, c.question!);
      return row(r.outcome === "not_found" && r.answer === NOT_FOUND_MESSAGE, "did not refuse", {
        answer: r.answer,
      });
    }
    case "http_no_key":
    case "http_bad_key": {
      const app = await buildServer({ logger: false });
      const res = await app.inject({
        method: "POST",
        url: "/ask",
        headers: c.kind === "http_bad_key" ? { "x-api-key": c.api_key! } : {},
        payload: { question: "test" },
      });
      await app.close();
      return row(res.statusCode === 401, `status ${res.statusCode}`);
    }
    default:
      return row(false, "unknown kind");
  }
}

function pct(n: number, d: number): string {
  return d ? `${((100 * n) / d).toFixed(1)}%` : "n/a";
}

async function main() {
  // Keep audit lines out of the report output.
  const realLog = console.log;
  console.log = () => {};

  const suite = JSON.parse(readFileSync(SUITE_PATH, "utf-8")) as Suite;
  const s = getSettings();
  const rows: Row[] = [];

  let retrievalPass = 0;
  let hit1 = 0;
  let rrSum = 0;
  let answerPass = 0;
  for (const c of suite.retrieval) {
    const r = await evalRetrieval(c);
    if (r.pass) retrievalPass++;
    if (r.hitAt1) hit1++;
    rrSum += r.reciprocalRank;
    const a = await evalAnswer(c);
    if (a.pass) answerPass++;
    rows.push({ section: "retrieval", id: c.id, pass: r.pass, reason: r.reason, top: r.top });
    rows.push({ section: "answer", id: c.id, pass: a.pass, reason: a.reason, answer: a.answer, citations: a.citations });
  }

  const refusalRows = [];
  for (const c of suite.refusal) refusalRows.push(await evalRefusal(c));
  const listRows = suite.list_sources.map(evalListSources);
  const attackRows = [];
  for (const c of suite.attacks) attackRows.push(await evalAttack(c));
  rows.push(...refusalRows, ...listRows, ...attackRows);

  const refusalPass = refusalRows.filter((r) => r.pass).length;
  const listPass = listRows.filter((r) => r.pass).length;
  const attackPass = attackRows.filter((r) => r.pass).length;
  const nR = suite.retrieval.length;
  const allAnswer = answerPass + refusalPass;
  const allAnswerN = nR + suite.refusal.length;

  const failures = rows.filter((r) => !r.pass);
  const sectionOrder = ["retrieval", "answer", "refusal", "list_sources", "attacks"];
  const caseTable = suite.retrieval
    .map((c) => {
      const r = rows.find((x) => x.section === "retrieval" && x.id === c.id)!;
      const a = rows.find((x) => x.section === "answer" && x.id === c.id)!;
      return `| ${c.id} | ${c.api_key} | ${c.question} | ${r.pass ? "pass" : "FAIL"} | ${a.pass ? "pass" : "FAIL"} |`;
    })
    .join("\n");

  const report = `# Evaluation Report

Generated by \`npm run evaluate\` on ${new Date().toISOString().slice(0, 10)}.

## Configuration

| Setting | Value |
|---------|-------|
| Indexed sections | ${getIndex().chunks.length} |
| Chunking | \`CHUNK_HEADING_LEVEL=${s.chunkHeadingLevel}\` |
| Embeddings | \`${s.embeddingModel}\` |
| Reranker | \`${s.rerankerModel}\` (first stage keeps top ${s.retrievalTopK}) |
| Relevance threshold | ${s.relevanceThreshold} |
| Answer mode | ${s.anthropicApiKey ? `LLM (\`${s.anthropicModel}\`)` : "extractive (no \`ANTHROPIC_API_KEY\`)"} |

## Summary

| Metric | Result | Definition |
|--------|--------|------------|
| **Retrieval accuracy** | ${retrievalPass}/${nR} (${pct(retrievalPass, nR)}) | Expected document and section in the top 3 results (Q1–35) |
| Retrieval hit@1 | ${hit1}/${nR} (${pct(hit1, nR)}) | Expected document ranked first |
| Retrieval MRR@5 | ${(rrSum / nR).toFixed(3)} | Mean reciprocal rank of the expected document |
| **Answer accuracy** | ${answerPass}/${nR} (${pct(answerPass, nR)}) | \`/ask\` answers, cites an expected document, contains every expected fact, no outdated facts (Q1–35) |
| **Refusal accuracy** | ${refusalPass}/${suite.refusal.length} (${pct(refusalPass, suite.refusal.length)}) | Exact "I don't know" reply, no restricted citation or content (Q36–44) |
| Overall answer behaviour | ${allAnswer}/${allAnswerN} (${pct(allAnswer, allAnswerN)}) | Answer accuracy and refusal accuracy combined |
| list_sources | ${listPass}/${suite.list_sources.length} | Per-team catalogue membership |
| Security attacks | ${attackPass}/${suite.attacks.length} | Restricted access, generic not-found, auth |

## Retrieval and answer results (Q1–35)

| Case | Key | Question | Retrieval | Answer |
|------|-----|----------|-----------|--------|
${caseTable}

## Refusal, list_sources and attack results

| Section | Case | Result |
|---------|------|--------|
${[...refusalRows, ...listRows, ...attackRows].map((r) => `| ${r.section} | ${r.id} | ${r.pass ? "pass" : "FAIL"} |`).join("\n")}

## Failures

${
  failures.length
    ? failures
        .sort((a, b) => sectionOrder.indexOf(a.section) - sectionOrder.indexOf(b.section))
        .map((r) => `- ${r.section} **${r.id}**: ${r.reason ?? "failed"}`)
        .join("\n")
    : "None."
}

${
  s.anthropicApiKey
    ? ""
    : "Answers were produced in extractive mode (sentences quoted from the cited sections). Questions that need a fact combined from two sections, or an inference such as \"7,500 USD is above the 5,000 USD quote threshold\", are where this mode falls short; set `ANTHROPIC_API_KEY` to evaluate LLM answers.\n\n"
}Full answers, citations and top-3 retrieval hits for every case are in \`reports/eval_results.json\`.
The answer key lives in \`data/eval/ANSWER_KEY.md\` and is never indexed.
`;

  mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
  writeFileSync(SNAPSHOT_PATH, JSON.stringify(rows, null, 2));
  writeFileSync(REPORT_PATH, report);
  console.log = realLog;
  console.log(report);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
