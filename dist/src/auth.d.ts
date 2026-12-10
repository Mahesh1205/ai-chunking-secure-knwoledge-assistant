export declare function resetAuthCache(): void;
export declare class HttpError extends Error {
    statusCode: number;
    constructor(statusCode: number, message: string);
}
export declare function hashForLog(value: string): string;
/** Configured key values, used only to redact them from logs. */
export declare function knownApiKeys(): string[];
export declare function constantTimeKeyCheck(provided: string, expected: string): boolean;
/** Look up the caller's team. Compares against every key in constant time per key. */
export declare function resolveTeamFromApiKey(apiKey: string): string;
export declare function allowedTeamsForCaller(team: string): Set<string>;
export declare function teamMayAccessChunk(callerTeam: string, chunkTeam: string): boolean;
export declare function requireApiKey(header: string | string[] | undefined): string;
