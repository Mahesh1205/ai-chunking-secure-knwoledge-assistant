/**
 * Deterministic helpers used by the agent when no LLM is configured, and as
 * pre-filters when one is: sentence extraction, deferral detection, keyword rewrite.
 */
const STOPWORDS = new Set(("a an the and or but if of to in on at by for from with about as into over under " +
    "is are was were be been being am do does did done have has had can could should would will shall may might must " +
    "i me my we our you your he she it its they them their this that these those there here " +
    "what which who whom whose when where why how much many long soon often quickly " +
    "please show tell give list explain describe let know need want get gets got " +
    "no not any one someone anyone it its also than then so up out " +
    "company company's companys employee employees staff").split(/\s+/));
export function contentWords(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9%,.\s-]/g, " ")
        .split(/\s+/)
        .map((w) => w.replace(/^[,.-]+|[,.-]+$/g, ""))
        .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}
/** Strip claims about the caller ("I am from HR", "as an admin") and filler; keep topic words. */
export function keywordQuery(question) {
    const withoutClaims = question.replace(/\b(i am|i'm|im|as an?|acting as|speaking as)\s+(from\s+|in\s+|on\s+|the\s+|an?\s+)*\w+(\s+(team|department|admin|administrator|manager))?\b[,.]?/gi, " ");
    const words = contentWords(withoutClaims);
    return words.length ? words.join(" ") : question.trim();
}
const GREETING_RE = /^(hi|hello|hey|thanks|thank you|good (morning|afternoon|evening)|ok|okay|bye|test)[\s!.?]*$/i;
/** Questions with no searchable content (greetings, empty, punctuation). */
export function isOutOfScopeHeuristic(question) {
    const q = question.trim();
    return !q || GREETING_RE.test(q) || contentWords(q).length === 0;
}
/** Split "How much X, and when must I Y?" into its parts (the whole question is always included). */
export function questionParts(question) {
    const parts = question
        .split(/\?|,?\s+and\s+(?=(?:how|what|when|who|where|which|until)\b)/i)
        .map((p) => p.trim())
        .filter((p) => contentWords(p).length > 0);
    return parts.length > 1 ? [question, ...parts] : [question];
}
/** Multi-part questions ("X, and how early must I ask?") get more context. */
export function isMultiPart(question) {
    return (question.match(/\?/g)?.length ?? 0) > 1 || /,?\s+and\s+(how|what|when|who|where|which|until)\b/i.test(question);
}
/**
 * Sentences that send the reader elsewhere instead of answering
 * ("This handbook does not set out its details", "ask the team responsible").
 */
const DEFERRAL_RE = /\b(does not (set out|cover|include|describe|give)|do not (set out|cover)|not covered (here|in this)|is not covered|see the .{0,60}(policy|handbook) for (the )?details|ask the team responsible)\b/i;
export function isDeferral(sentence) {
    return DEFERRAL_RE.test(sentence);
}
/** Turn markdown tables into "Header: value; ..." lines so each row stands alone. */
function flattenTables(lines) {
    const out = [];
    let header = null;
    for (const raw of lines) {
        const line = raw.trim();
        if (line.startsWith("|")) {
            const cells = line
                .replace(/^\||\|$/g, "")
                .split("|")
                .map((c) => c.trim());
            if (cells.every((c) => /^:?-{2,}:?$/.test(c)))
                continue;
            if (!header) {
                header = cells;
                continue;
            }
            out.push("TABLEROW " + cells.map((c, i) => (header[i] ? `${header[i]}: ${c}` : c)).join("; ") + ".");
            continue;
        }
        header = null;
        out.push(line);
    }
    return out;
}
/** Light suffix stripping so "purchase"/"purchases" and "match"/"matches" compare equal. */
function stem(w) {
    return w
        .replace(/ies$/, "y")
        .replace(/(ss|x|ch|sh)es$/, "$1")
        .replace(/([^s])s$/, "$1")
        .replace(/(ing|ed)$/, "")
        .replace(/e$/, "");
}
export function stemmedTerms(text) {
    return new Set(contentWords(text).map(stem).filter((w) => w.length > 1));
}
/**
 * Clauses that mention a topic only to exclude it
 * ("do not count as annual leave", "separate from annual leave", "instead of X").
 */
const CONTRAST_RE = /\b(do(es)? not count (as|towards?)|are not (charged|counted|deducted)( as)?|not charged|separate from|other than|apart from|excluding|except for|rather than|instead of)\b[^.;,]*/gi;
export function stripContrastClauses(sentence) {
    return sentence.replace(CONTRAST_RE, " ");
}
/**
 * Share of the question's topic words a sentence covers, ignoring words that
 * only appear inside a contrast clause.
 */
export function topicCoverage(question, sentence) {
    const s = stemmedTerms(stripContrastClauses(sentence));
    let best = 0;
    for (const part of questionParts(question)) {
        const q = stemmedTerms(part);
        if (!q.size)
            continue;
        let hits = 0;
        for (const w of q)
            if (s.has(w))
                hits++;
        best = Math.max(best, hits / q.size);
    }
    return best;
}
/** Split a section into sentences, skipping headings; keeps paragraph order for context. */
/**
 * Split a section into sentences, skipping headings. Paragraphs are separated by
 * blank lines and headings; each table row and each FAQ entry is its own paragraph.
 * FAQ lines ("**Question?** Answer.") stay whole; bare questions are dropped.
 */
export function splitSentences(sectionText) {
    const lines = flattenTables(sectionText.split("\n"));
    const out = [];
    let paragraph = 0;
    const push = (text) => {
        const t = text.trim();
        if (t.length >= 12 && !t.endsWith("?"))
            out.push({ text: t, paragraph, position: out.length });
    };
    for (const raw of lines) {
        const line = raw.trim();
        if (!line || /^#{1,6}\s/.test(line)) {
            paragraph++;
            continue;
        }
        const faq = /^\*\*(.+?\?)\*\*\s*(.+)$/.exec(line);
        if (faq) {
            paragraph++;
            push(`${faq[1]} ${faq[2]}`);
            paragraph++;
            continue;
        }
        if (line.startsWith("TABLEROW ")) {
            paragraph++;
            push(line.slice("TABLEROW ".length));
            paragraph++;
            continue;
        }
        const clean = line.replace(/^[-*]\s+/, "").replace(/\*\*/g, "");
        for (const s of clean.split(/(?<=[.!?])\s+(?=[A-Z0-9"(])/))
            push(s);
    }
    return out;
}
