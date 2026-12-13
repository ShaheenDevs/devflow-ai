# MCP Server

DevFlow AI's remote MCP service uses Node.js, Express 5, and the split MCP TypeScript SDK v2 packages.

## Requirements
- Node.js 20+
- npm

## Run locally
1. Copy .env.example to .env if you need to override HOST or PORT.
2. Run npm install.
3. Run npm test.
4. Run npm start.
5. Check GET /health and POST /mcp.

## Current capabilities
- Stateless Streamable HTTP transport on POST /mcp.
- Public read-only devflow_status tool.
- Bounded JSON request body and safe HTTP error responses.

## Explicit limitations
- GitHub OAuth and MCP OAuth 2.1 are not implemented.
- No GitHub account or repository tools are registered.
- No user tokens are accepted or stored.
- The status tool is public and must not be mistaken for a GitHub connection.
- Do not deploy as a production GitHub integration until OAuth, token isolation, authorization, security tests, and HTTPS hosting are complete.

## Tests
Run npm test. The test suite covers health status, unsupported HTTP methods, and oversized request bodies. These tests have been authored but have not yet been executed in the project environment.
