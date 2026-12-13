# MCP Server

DevFlow AI's remote MCP service uses Node.js, Express 5, and the split MCP TypeScript SDK v2 packages.

## Requirements
- Node.js 20+
- npm

## Run locally
1. Copy .env.example to .env if you need to override HOST, PORT, or ALLOWED_HOSTS.
2. Run npm install.
3. Run npm test.
4. Run npm start.
5. Check GET /health and POST /mcp.

## Current capabilities
- Stateless Streamable HTTP transport on POST /mcp.
- Public read-only devflow_status tool.
- Bounded JSON request body and safe HTTP error responses.
- Exact Host-header allowlist through ALLOWED_HOSTS (comma-separated hostnames), including malformed-header rejection.

## Explicit limitations
- GitHub OAuth and MCP OAuth 2.1 are not implemented.
- No GitHub account or repository tools are registered.
- No user tokens are accepted or stored.
- The status tool is public and must not be mistaken for a GitHub connection.
- Configure ALLOWED_HOSTS to the exact deployed hostname before production exposure.
- Do not deploy as a production GitHub integration until OAuth, token isolation, authorization, security tests, and HTTPS hosting are complete.

## Tests
Run npm test. The test suite covers health status, Host-header and malformed-header rejection, unsupported HTTP methods, oversized request bodies, and malformed JSON. GitHub Actions runs syntax checks and the test suite on pushes and pull requests. Check CI for the actual result; authored tests are not equivalent to passing tests.
