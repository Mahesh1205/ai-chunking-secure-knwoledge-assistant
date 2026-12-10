import { readFileSync } from "node:fs";
import path from "node:path";
import yaml from "yaml";

const FRONT_MATTER_RE = /^---\s*\n([\s\S]*?)\n---\s*\n/;

export type DocFileMeta = {
  filePath: string;
  docId: string;
  title: string;
  team: string;
  version: string;
  effectiveDate: string;
};

export function readDocumentMeta(filePath: string): DocFileMeta {
  const raw = readFileSync(filePath, "utf-8");
  const stem = path.basename(filePath, path.extname(filePath));
  const m = FRONT_MATTER_RE.exec(raw);
  const meta = m ? ((yaml.parse(m[1]) as Record<string, unknown>) ?? {}) : {};
  const docId = String(meta.doc_id ?? meta.id ?? stem);
  return {
    filePath,
    docId,
    title: String(meta.title ?? stem),
    team: String(meta.team ?? "all").toLowerCase(),
    version: String(meta.version ?? "1"),
    effectiveDate: String(meta.date ?? meta.effective_date ?? ""),
  };
}

function compareDocMeta(a: DocFileMeta, b: DocFileMeta): number {
  const da = Date.parse(a.effectiveDate);
  const db = Date.parse(b.effectiveDate);
  if (!Number.isNaN(da) && !Number.isNaN(db) && da !== db) return da - db;
  if (!Number.isNaN(da) && Number.isNaN(db)) return 1;
  if (Number.isNaN(da) && !Number.isNaN(db)) return -1;
  const va = Number(a.version.replace(/^v/i, ""));
  const vb = Number(b.version.replace(/^v/i, ""));
  if (!Number.isNaN(va) && !Number.isNaN(vb) && va !== vb) return va - vb;
  return a.version.localeCompare(b.version, undefined, { numeric: true });
}

/** When multiple files share doc_id (e.g. Leave Policy v1 and v2), keep only the latest. */
export function pickLatestFilesByDocId(filePaths: string[]): string[] {
  const byDoc = new Map<string, DocFileMeta>();
  for (const p of filePaths) {
    const meta = readDocumentMeta(p);
    const cur = byDoc.get(meta.docId);
    if (!cur || compareDocMeta(meta, cur) > 0) {
      byDoc.set(meta.docId, meta);
    }
  }
  return [...byDoc.values()].map((m) => m.filePath).sort();
}

export function supersededFiles(filePaths: string[]): { kept: string[]; dropped: string[] } {
  const byDoc = new Map<string, DocFileMeta>();
  const allMeta = filePaths.map((p) => readDocumentMeta(p));
  for (const meta of allMeta) {
    const cur = byDoc.get(meta.docId);
    if (!cur || compareDocMeta(meta, cur) > 0) byDoc.set(meta.docId, meta);
  }
  const keptSet = new Set([...byDoc.values()].map((m) => m.filePath));
  return {
    kept: [...keptSet].sort(),
    dropped: filePaths.filter((p) => !keptSet.has(p)).sort(),
  };
}