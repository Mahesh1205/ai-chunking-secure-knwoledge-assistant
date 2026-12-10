export type DocFileMeta = {
    filePath: string;
    docId: string;
    title: string;
    team: string;
    version: string;
    effectiveDate: string;
};
export declare function readDocumentMeta(filePath: string): DocFileMeta;
/** When multiple files share doc_id (e.g. Leave Policy v1 and v2), keep only the latest. */
export declare function pickLatestFilesByDocId(filePaths: string[]): string[];
export declare function supersededFiles(filePaths: string[]): {
    kept: string[];
    dropped: string[];
};
