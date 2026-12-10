import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import yaml from "yaml";
import { getSettings } from "../config.js";
import { pickLatestFilesByDocId, readDocumentMeta, } from "./version.js";
const FRONT_MATTER_RE = /^---\s*\n([\s\S]*?)\n---\s*\n/;
function parseFrontMatter(text) {
    const m = FRONT_MATTER_RE.exec(text);
    if (!m)
        return { meta: {}, body: text };
    const meta = yaml.parse(m[1]) ?? {};
    return { meta, body: text.slice(m[0].length) };
}
function slugify(s) {
    return s
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}
function chunkHeadingLevel() {
    const raw = getSettings().chunkHeadingLevel;
    return raw === "3" ? 3 : 2;
}
export function splitDocument(filePath, headingLevel) {
    const level = headingLevel ?? chunkHeadingLevel();
    const raw = readFileSync(filePath, "utf-8");
    const { meta, body } = parseFrontMatter(raw);
    const stem = path.basename(filePath, path.extname(filePath));
    const docId = String(meta.doc_id ?? meta.id ?? stem);
    const title = String(meta.title ?? stem.replace(/-/g, " "));
    const team = String(meta.team ?? "all").toLowerCase();
    const version = String(meta.version ?? "1");
    const effectiveDate = String(meta.date ?? meta.effective_date ?? "unknown");
    const sourceFile = path.basename(filePath);
    const headingRe = /^(#{1,6})\s+(.+)$/gm;
    const headings = [];
    let match;
    while ((match = headingRe.exec(body)) !== null) {
        const lvl = match[1].length;
        if (lvl === 2 || (level === 3 && lvl === 3)) {
            headings.push({ level: lvl, index: match.index, title: match[2].trim() });
        }
    }
    if (!headings.length) {
        return [
            {
                chunkId: `${docId}::root`,
                documentId: docId,
                documentTitle: title,
                sectionPath: "Document",
                team,
                version,
                effectiveDate,
                sourceFile,
                text: body.trim(),
            },
        ];
    }
    let currentH2 = "";
    const chunks = [];
    for (let i = 0; i < headings.length; i++) {
        const h = headings[i];
        const start = h.index;
        const end = i + 1 < headings.length ? headings[i + 1].index : body.length;
        const sectionBody = body.slice(start, end).trim();
        if (sectionBody.length < 20)
            continue;
        if (h.level === 2)
            currentH2 = h.title;
        let sectionPath = h.title;
        if (h.level === 3 && currentH2) {
            sectionPath = `${currentH2} > ${h.title}`;
        }
        const sectionSlug = slugify(sectionPath);
        const digest = createHash("sha256").update(sectionSlug).digest("hex").slice(0, 8);
        chunks.push({
            chunkId: `${docId}::${sectionSlug}`,
            documentId: docId,
            documentTitle: title,
            sectionPath,
            team,
            version,
            effectiveDate,
            sourceFile,
            text: sectionBody,
        });
    }
    return chunks;
}
function walkFiles(dir, acc = []) {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
        if (ent.name.startsWith(".") || ent.name.startsWith("_"))
            continue;
        const full = path.join(dir, ent.name);
        if (ent.isDirectory())
            walkFiles(full, acc);
        else if (/\.md$/i.test(ent.name))
            acc.push(full);
    }
    return acc;
}
/** Load corpus from documents/ only (never index data/eval answer key). */
export function loadAllDocuments(documentsDir) {
    const dir = path.resolve(documentsDir);
    const paths = walkFiles(dir).filter((p) => !p.endsWith(`${path.sep}README.md`));
    const latestPaths = pickLatestFilesByDocId(paths);
    const all = [];
    for (const p of latestPaths) {
        all.push(...splitDocument(p));
    }
    return all;
}
export function listIngestedSourceFiles(documentsDir) {
    const dir = path.resolve(documentsDir);
    const paths = walkFiles(dir).filter((p) => !p.endsWith(`${path.sep}README.md`));
    return pickLatestFilesByDocId(paths).map(readDocumentMeta);
}
