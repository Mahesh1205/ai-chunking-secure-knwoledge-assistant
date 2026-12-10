import { allowedTeamsForCaller, resolveTeamFromApiKey } from "../auth.js";
import { getSettings } from "../config.js";
import { NOT_FOUND_MESSAGE } from "../constants.js";
import * as store from "../retrieval/store.js";
export { NOT_FOUND_MESSAGE };
/** Team and visible tags always come from the API key, never from the request text. */
function callerTeams(apiKey) {
    const team = resolveTeamFromApiKey(apiKey);
    return { team, allowed: allowedTeamsForCaller(team) };
}
export async function searchKnowledge(apiKey, query, topK = 5) {
    const { allowed } = callerTeams(apiKey);
    return store.search(query, allowed, topK);
}
/** Same ACL as searchKnowledge, but includes full section text (agent use only). */
export async function searchKnowledgeSections(apiKey, query, topK = 5) {
    const { allowed } = callerTeams(apiKey);
    return store.searchSections(query, allowed, topK);
}
export function getDocumentSection(apiKey, chunkId) {
    const { allowed } = callerTeams(apiKey);
    return store.getSection(chunkId, allowed);
}
export function listSources(apiKey) {
    const { allowed } = callerTeams(apiKey);
    return store.listSources(allowed);
}
/** Sections whose reranker score clears the relevance threshold. */
export function relevantResults(results, minScore = getSettings().relevanceThreshold) {
    return results.filter((r) => r.score >= minScore);
}
export function resultsAreRelevant(results, minScore) {
    return relevantResults(results, minScore).length > 0;
}
