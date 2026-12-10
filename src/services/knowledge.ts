import { allowedTeamsForCaller, resolveTeamFromApiKey } from "../auth.js";
import { getSettings } from "../config.js";
import { NOT_FOUND_MESSAGE } from "../constants.js";
import type { ListSourcesItem, RetrievedSection, SearchResult } from "../models.js";
import * as store from "../retrieval/store.js";

export { NOT_FOUND_MESSAGE };

/** Team and visible tags always come from the API key, never from the request text. */
function callerTeams(apiKey: string): { team: string; allowed: Set<string> } {
  const team = resolveTeamFromApiKey(apiKey);
  return { team, allowed: allowedTeamsForCaller(team) };
}

export async function searchKnowledge(
  apiKey: string,
  query: string,
  topK = 5,
): Promise<SearchResult[]> {
  const { allowed } = callerTeams(apiKey);
  return store.search(query, allowed, topK);
}

/** Same ACL as searchKnowledge, but includes full section text (agent use only). */
export async function searchKnowledgeSections(
  apiKey: string,
  query: string,
  topK = 5,
): Promise<RetrievedSection[]> {
  const { allowed } = callerTeams(apiKey);
  return store.searchSections(query, allowed, topK);
}

export function getDocumentSection(apiKey: string, chunkId: string): SearchResult | null {
  const { allowed } = callerTeams(apiKey);
  return store.getSection(chunkId, allowed);
}

export function listSources(apiKey: string): ListSourcesItem[] {
  const { allowed } = callerTeams(apiKey);
  return store.listSources(allowed);
}

/** Sections whose reranker score clears the relevance threshold. */
export function relevantResults<T extends SearchResult>(
  results: T[],
  minScore = getSettings().relevanceThreshold,
): T[] {
  return results.filter((r) => r.score >= minScore);
}

export function resultsAreRelevant(results: SearchResult[], minScore?: number): boolean {
  return relevantResults(results, minScore).length > 0;
}
