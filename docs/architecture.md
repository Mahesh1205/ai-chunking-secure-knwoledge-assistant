# Architecture

```mermaid
flowchart TB
  subgraph clients [Clients]
    MCP[Claude MCP Client]
    APP[Company Apps]
  end

  subgraph server [Node.js Secure Knowledge Assistant]
    API[Fastify POST /ask]
    MCPsrv[MCP Stdio Server]
    AUTH[API Key to Team]
    AGENT[LangGraph.js Agent]
    RET[Embed + cross-encoder rerank]
    IDX[(vector-index.json)]
    AUDIT[JSON Audit Logs]
  end

  subgraph ingest [Ingestion]
    DOCS[Markdown or TXT]
    SPLIT[Section Splitter]
    EMB[Transformers.js]
  end

  MCP --> MCPsrv
  APP --> API
  API --> AUTH
  MCPsrv --> AUTH
  AUTH --> AGENT
  AUTH --> RET
  AGENT --> RET
  RET --> IDX
  AGENT --> AUDIT
  API --> AUDIT
  DOCS --> SPLIT --> EMB --> IDX
```

## LangGraph.js flow

```mermaid
stateDiagram-v2
  [*] --> route
  route --> retrieve: knowledge question
  route --> refuseAnswer: out of scope
  retrieve --> grade
  grade --> generate: relevant evidence
  grade --> rewrite: no evidence (first try)
  grade --> refuseAnswer: no evidence after rewrite
  rewrite --> retrieve
  generate --> [*]
  refuseAnswer --> [*]
```