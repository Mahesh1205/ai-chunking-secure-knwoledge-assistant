import { describe, expect, it } from "vitest";
import { allowedTeamsForCaller, resolveTeamFromApiKey, teamMayAccessChunk } from "../src/auth.js";

describe("auth", () => {
  it("resolves assignment hr key", () => {
    expect(resolveTeamFromApiKey("hr_key")).toBe("hr");
  });

  it("hr sees hr and all docs only", () => {
    const allowed = allowedTeamsForCaller("hr");
    expect(allowed.has("hr")).toBe(true);
    expect(allowed.has("all")).toBe(true);
    expect(allowed.has("finance")).toBe(false);
  });

  it("general sees all-tagged docs only", () => {
    const allowed = allowedTeamsForCaller("general");
    expect(allowed.has("all")).toBe(true);
    expect(allowed.has("hr")).toBe(false);
  });

  it("chunk access", () => {
    expect(teamMayAccessChunk("hr", "finance")).toBe(false);
    expect(teamMayAccessChunk("hr", "all")).toBe(true);
  });
});