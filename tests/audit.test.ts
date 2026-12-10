import { afterEach, describe, expect, it, vi } from "vitest";
import { buildServer } from "../src/api/server.js";
import { logCall, redactQuery } from "../src/audit.js";

function captureStderr() {
  const lines: string[] = [];
  const spy = vi.spyOn(process.stderr, "write").mockImplementation((chunk: unknown) => {
    lines.push(String(chunk));
    return true;
  });
  return { lines, spy };
}

afterEach(() => vi.restoreAllMocks());

describe("audit log", () => {
  it("records time, team, tool, query and outcome without the raw key", () => {
    const { lines } = captureStderr();
    logCall({ apiKey: "hr_key", tool: "search_knowledge", query: "annual leave", outcome: "answered" });
    const rec = JSON.parse(lines[0]!);
    expect(rec).toMatchObject({ team: "hr", tool: "search_knowledge", query: "annual leave", outcome: "answered" });
    expect(Date.parse(rec.timestamp)).not.toBeNaN();
    expect(lines[0]).not.toContain("hr_key");
    expect(rec.apiKeyHash).toMatch(/^[0-9a-f]{16}$/);
  });

  it("redacts API keys and tokens typed into the query", () => {
    expect(redactQuery("my key is finance_key ok")).not.toContain("finance_key");
    expect(redactQuery("token sk-abcdefghijklmnop123")).not.toContain("sk-abcdefghijklmnop123");
  });

  it("logs rejected /ask calls (missing key, bad key, bad body)", async () => {
    const { lines } = captureStderr();
    const app = await buildServer({ logger: false });
    const noKey = await app.inject({ method: "POST", url: "/ask", payload: { question: "q" } });
    const badKey = await app.inject({
      method: "POST",
      url: "/ask",
      headers: { "x-api-key": "not-a-real-key" },
      payload: { question: "q" },
    });
    const badBody = await app.inject({
      method: "POST",
      url: "/ask",
      headers: { "x-api-key": "general_key" },
      payload: { nope: 1 },
    });
    await app.close();
    expect([noKey.statusCode, badKey.statusCode, badBody.statusCode]).toEqual([401, 401, 400]);
    const outcomes = lines.map((l) => JSON.parse(l).outcome);
    expect(outcomes).toEqual(["unauthorized", "unauthorized", "bad_request"]);
    expect(lines.join("")).not.toContain("not-a-real-key");
  });
});
