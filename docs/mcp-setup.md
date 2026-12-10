# MCP setup (Claude Desktop / Cursor)

Tools: `search_knowledge`, `get_document_section`, `list_sources`. Team is derived **only** from `SKA_API_KEY`.

```json
{
  "mcpServers": {
    "secure-knowledge-assistant": {
      "command": "npx",
      "args": ["tsx", "mcp-server/index.ts"],
      "cwd": "/path/to/c2-assignment",
      "env": {
        "SKA_API_KEY": "general_key",
        "INDEX_PATH": "/path/to/c2-assignment/data/vector-index.json",
        "API_KEYS_CONFIG": "/path/to/c2-assignment/config/api_keys.yaml",
        "TEAMS_CONFIG": "/path/to/c2-assignment/config/teams.yaml"
      }
    }
  }
}
```

Run `npm run ingest` before connecting MCP. After `npm run build` you can use `"command": "node", "args": ["dist/mcp-server/index.js"]` instead of `tsx`.

Audit logs go to stderr because stdout carries the MCP protocol.