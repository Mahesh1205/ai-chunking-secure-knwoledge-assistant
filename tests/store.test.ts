import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetSettingsCache } from "../src/config.js";
import { getSection, listSources, reloadIndex, resolveChunkRef } from "../src/retrieval/store.js";

const chunk = (documentId: string, team: string, sectionPath: string) => ({
  chunkId: `${documentId}::${sectionPath.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  documentId,
  documentTitle: documentId,
  sectionPath,
  team,
  version: "1",
  effectiveDate: "2026-01-01",
  sourceFile: `${documentId}.md`,
  text: `${sectionPath} body text`,
  embedding: [1, 0],
});

describe("chunk resolution", () => {
  const prev = process.env.INDEX_PATH;
  beforeAll(() => {
    const dir = mkdtempSync(path.join(tmpdir(), "ska-index-"));
    const file = path.join(dir, "index.json");
    writeFileSync(
      file,
      JSON.stringify({
        model: "test",
        chunks: [
          chunk("hr-secret", "hr", "Overview"),
          chunk("all-public", "all", "Overview"),
          chunk("all-public", "all", "Band Structure"),
        ],
      }),
    );
    process.env.INDEX_PATH = file;
    resetSettingsCache();
    reloadIndex();
  });
  afterAll(() => {
    if (prev === undefined) delete process.env.INDEX_PATH;
    else process.env.INDEX_PATH = prev;
    resetSettingsCache();
    reloadIndex();
  });

  const general = new Set(["all"]);
  const hr = new Set(["hr", "all"]);

  it("never resolves a restricted chunk", () => {
    expect(resolveChunkRef("hr-secret::overview", general)).toBeUndefined();
    expect(resolveChunkRef("hr-secret/overview", general)).toBeUndefined();
    expect(resolveChunkRef("hr-secret::overview", hr)?.documentId).toBe("hr-secret");
  });

  it("requires an exact document id (no suffix matching across documents)", () => {
    expect(resolveChunkRef("x::overview", general)).toBeUndefined();
    expect(resolveChunkRef("::overview", general)).toBeUndefined();
    expect(resolveChunkRef("all-public::", general)).toBeUndefined();
    expect(resolveChunkRef("", general)).toBeUndefined();
  });

  it("resolves doc/section-slug and section titles", () => {
    expect(resolveChunkRef("all-public/band-structure", general)?.sectionPath).toBe("Band Structure");
    expect(resolveChunkRef("all-public/Band Structure", general)?.sectionPath).toBe("Band Structure");
  });

  it("restricted and missing sections look identical", () => {
    expect(getSection("hr-secret::overview", general)).toBeNull();
    expect(getSection("nope::overview", general)).toBeNull();
  });

  it("list_sources filters by team", () => {
    expect(listSources(general).map((s) => s.documentId)).toEqual(["all-public"]);
    expect(listSources(hr).map((s) => s.documentId).sort()).toEqual(["all-public", "hr-secret"]);
  });
});
