import { describe, expect, it } from "vitest";
import { runAsk } from "../src/agent/graph.js";
import { NOT_FOUND_MESSAGE } from "../src/constants.js";

describe("agent routing", () => {
  it("refuses out-of-scope messages without citations", async () => {
    const r = await runAsk("general_key", "hello");
    expect(r).toEqual({ answer: NOT_FOUND_MESSAGE, citations: [], outcome: "not_found" });
  });

  it("rejects an invalid key before any retrieval", async () => {
    await expect(runAsk("not-a-real-key", "What is the dress code?")).rejects.toThrow("Invalid API key");
  });
});
