import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetSettingsCache } from "../src/config.js";
import { loadAllDocuments, splitDocument } from "../src/ingestion/splitter.js";
import { pickLatestFilesByDocId } from "../src/ingestion/version.js";

describe("splitter and versioning", () => {
  let dir = "";

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "ska-docs-"));
    process.env.CHUNK_HEADING_LEVEL = "3";
    resetSettingsCache();
  });

  afterEach(() => {
    delete process.env.CHUNK_HEADING_LEVEL;
    resetSettingsCache();
  });

  it("picks latest doc_id by date", () => {
    const v1 = path.join(dir, "leave-v1.md");
    const v2 = path.join(dir, "leave-v2.md");
    writeFileSync(
      v1,
      `---
title: Leave Policy
doc_id: leave-policy
team: hr
date: 2024-01-01
version: v1
---
## Annual Leave\n20 days\n`,
    );
    writeFileSync(
      v2,
      `---
title: Leave Policy
doc_id: leave-policy
team: hr
date: 2025-01-01
version: v2
---
## Annual Leave\n24 days\n`,
    );
    const kept = pickLatestFilesByDocId([v1, v2]);
    expect(kept).toEqual([v2]);
    const chunks = loadAllDocuments(dir);
    expect(chunks.some((c) => c.text.includes("24 days"))).toBe(true);
    expect(chunks.some((c) => c.text.includes("20 days"))).toBe(false);
  });

  it("chunks handbook ### when CHUNK_HEADING_LEVEL=3", () => {
    const file = path.join(dir, "handbook.md");
    writeFileSync(
      file,
      `---
title: Employee Handbook
doc_id: employee-handbook
team: all
date: 2025-01-01
version: 1
---
## 5. Remote and Hybrid Working\nintro\n### 5.3\n20 days abroad\n`,
    );
    const chunks = splitDocument(file, 3);
    expect(chunks.some((c) => c.sectionPath.includes("5.3"))).toBe(true);
  });
});