# MCP Server

DevFlow AI uses Node.js, Express 5 and the split MCP TypeScript SDK v2 packages.

## Requirements and local run
- Node.js 20+ and npm; MySQL 8+ for authenticated OAuth and GitHub access.
- Configure .env from .env.example.
- Run npm install, npm test, npm run db:migrate (isolated DB), then npm start.
- Check GET /health; MCP uses stateless Streamable HTTP at POST /mcp.

## Current capabilities
- Public devflow_status and authenticated devflow_profile.
- MCP OAuth 2.1 discovery, CIMD authorization, PKCE consent/token flow and revocation.
- Read-only GitHub repository, file, directory, branch and PR tools.
- Approval-gated github_create_branch, github_commit_files and github_create_pull_request. Writes are restricted to devflow/<slug> feature branches, use expected SHAs and non-force ref updates, and never merge PRs.
- Every GitHub operation uses the validated MCP user's encrypted credential; near-expiry credentials are refreshed and rotated atomically.
- Write tools require github:write plus GitHub App repository Contents read/write and Pull requests read/write permissions.
- Bounded HTTP requests, API pagination, file output and exact Host-header allowlist.

## Explicit limitations
- Production HTTPS hostname and OAuth manifest endpoints are not configured; mcp.json remains a placeholder with auth:none.
- Live MySQL migration/rollback, real GitHub App permissions and live ChatGPT CIMD have not been verified.
- Existing-account linking and server-side browser-session revocation remain pending.
- No file deletion, force-push, default/protected branch updates or PR merge tools are exposed.
- Do not deploy as production-ready until database, provider, TLS, security and operational release gates are complete.

## Tests
Run npm test. GitHub Actions on Node.js 22 is the authoritative CI result.
