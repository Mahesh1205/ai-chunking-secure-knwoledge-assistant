import type { SectionChunk } from "../models.js";
import { type DocFileMeta } from "./version.js";
export type ChunkHeadingLevel = 2 | 3;
export declare function splitDocument(filePath: string, headingLevel?: ChunkHeadingLevel): SectionChunk[];
/** Load corpus from documents/ only (never index data/eval answer key). */
export declare function loadAllDocuments(documentsDir: string): SectionChunk[];
export declare function listIngestedSourceFiles(documentsDir: string): DocFileMeta[];
