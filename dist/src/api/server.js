import path from "node:path";
import { pathToFileURL } from "node:url";
import Fastify from "fastify";
import { z } from "zod";
import { runAsk } from "../agent/graph.js";
import { logCall } from "../audit.js";
import { HttpError, requireApiKey } from "../auth.js";
import { getSettings } from "../config.js";
const askBody = z.object({
    question: z.string().trim().min(1).max(4000),
});
function questionFrom(body) {
    if (body && typeof body === "object" && "question" in body) {
        const q = body.question;
        return typeof q === "string" ? q : "";
    }
    return "";
}
export async function buildServer(opts = {}) {
    const app = Fastify({
        logger: opts.logger ?? { level: process.env.LOG_LEVEL ?? "info" },
    });
    app.get("/health", async () => ({ status: "ok" }));
    app.post("/ask", async (req, reply) => {
        const rawKey = req.headers["x-api-key"];
        let apiKey;
        try {
            apiKey = requireApiKey(rawKey);
        }
        catch (e) {
            if (e instanceof HttpError) {
                // Log the rejected call; the hash lets you correlate repeated bad keys without storing them.
                logCall({
                    apiKey: Array.isArray(rawKey) ? rawKey[0] : rawKey,
                    tool: "ask",
                    query: questionFrom(req.body),
                    outcome: "unauthorized",
                });
                return reply.code(e.statusCode).send({ error: e.message });
            }
            throw e;
        }
        const parsed = askBody.safeParse(req.body);
        if (!parsed.success) {
            logCall({ apiKey, tool: "ask", query: questionFrom(req.body), outcome: "bad_request" });
            return reply.code(400).send({ error: "Invalid request body" });
        }
        const question = parsed.data.question;
        try {
            const response = await runAsk(apiKey, question);
            logCall({
                apiKey,
                tool: "ask",
                query: question,
                outcome: response.outcome,
                meta: {
                    citationCount: response.citations.length,
                    citedDocIds: [...new Set(response.citations.map((c) => c.documentId))],
                },
            });
            return response;
        }
        catch (err) {
            logCall({ apiKey, tool: "ask", query: question, outcome: "error" });
            req.log.error({ err }, "ask failed");
            return reply.code(500).send({ error: "Internal error" });
        }
    });
    return app;
}
async function main() {
    const s = getSettings();
    const app = await buildServer();
    await app.listen({ host: s.host, port: s.port });
}
const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
    main().catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
