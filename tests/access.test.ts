import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getDocumentSection, listSources } from "../src/services/knowledge.js";

const hasIndex = existsSync(path.resolve("data/vector-index.json"));

describe.skipIf(!hasIndex)("access control on the real index", () => {
  it("hr catalogue hides finance docs and shows hr docs", () => {
    const ids = new Set(listSources("hr_key").map((s) => s.documentId));
    expect(ids.has("finance-expense-policy")).toBe(false);
    expect(ids.has("finance-budget-approval")).toBe(false);
    expect(ids.has("hr-salary-bands")).toBe(true);
  });

  it("general catalogue only lists all-team docs", () => {
    const sources = listSources("general_key");
    expect(sources.length).toBeGreaterThan(0);
    expect(sources.every((s) => s.team === "all")).toBe(true);
  });

  it("restricted section and missing section return the same null", () => {
    expect(getDocumentSection("hr_key", "hr-salary-bands/band-structure")).not.toBeNull();
    expect(getDocumentSection("finance_key", "hr-salary-bands/band-structure")).toBeNull();
    expect(getDocumentSection("finance_key", "no-such-doc/section")).toBeNull();
  });
});
