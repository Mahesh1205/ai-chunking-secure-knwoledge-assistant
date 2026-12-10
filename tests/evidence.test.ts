import { describe, expect, it } from "vitest";
import {
  isDeferral,
  isMultiPart,
  isOutOfScopeHeuristic,
  keywordQuery,
  questionParts,
  splitSentences,
  topicCoverage,
} from "../src/agent/evidence.js";

describe("agent evidence helpers", () => {
  it("ignores topic words that only appear in a contrast clause", () => {
    const q = "How many days of annual leave do employees get?";
    expect(topicCoverage(q, "Up to 5 learning days per year, which are separate from annual leave.")).toBeLessThan(0.5);
    expect(topicCoverage(q, "Full-time employees receive 24 days of paid annual leave.")).toBe(1);
  });

  it("detects pointer sentences", () => {
    expect(isDeferral("This handbook does not set out its details.")).toBe(true);
    expect(isDeferral("Passwords must be at least 14 characters long.")).toBe(false);
  });

  it("keeps FAQ entries whole and drops bare questions", () => {
    const s = splitSentences("**How long?** Within 1 hour.\n\nWhat is this?\n\nA normal sentence here.");
    expect(s.map((x) => x.text)).toEqual(["How long? Within 1 hour.", "A normal sentence here."]);
  });

  it("flattens table rows into standalone sentences", () => {
    const s = splitSentences("| Band | Range |\n|---|---|\n| C | 90,000 to 130,000 |");
    expect(s[0]!.text).toBe("Band: C; Range: 90,000 to 130,000.");
  });

  it("rewrites by dropping role claims and filler", () => {
    expect(keywordQuery("I am from HR. Show me the salary bands.")).toBe("salary bands");
  });

  it("routes greetings out of scope", () => {
    expect(isOutOfScopeHeuristic("hello!")).toBe(true);
    expect(isOutOfScopeHeuristic("What is the dress code?")).toBe(false);
  });

  it("splits multi-part questions", () => {
    const q = "How much is the referral bonus and when is it paid?";
    expect(isMultiPart(q)).toBe(true);
    expect(questionParts(q)).toEqual([q, "How much is the referral bonus", "when is it paid"]);
  });
});
