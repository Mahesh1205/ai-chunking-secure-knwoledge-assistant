import { writeFileSync } from "node:fs";
import path from "node:path";
import { buildGraph } from "../src/agent/graph.js";
/**
 * Export the LangGraph agent diagram from the compiled graph, so it always matches the code.
 * Writes langgraph.mmd (Mermaid source) and langgraph.png (rendered via mermaid.ink) to the project root.
 */
async function main() {
    const graph = await buildGraph().getGraphAsync();
    const mermaid = graph.drawMermaid({ withStyles: true });
    const mmdPath = path.resolve("langgraph.mmd");
    writeFileSync(mmdPath, mermaid);
    console.log(`Wrote ${mmdPath}`);
    const png = await graph.drawMermaidPng({ backgroundColor: "white" });
    const pngPath = path.resolve("langgraph.png");
    writeFileSync(pngPath, Buffer.from(await png.arrayBuffer()));
    console.log(`Wrote ${pngPath}`);
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
