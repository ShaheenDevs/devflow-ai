# MCP Server

DevFlow AI's remote MCP service uses Node.js, Express 5, and the split MCP TypeScript SDK v2 packages.

## Requirements
- Node.js 20+
- npm
- MySQL 8+ for authenticated OAuth and per-user GitHub repository access

## Run locally
1. Configure the environment variables documented in `.env.example`.
2. Run `npm install`.
3. Run `npm test`.
4. Run database migrations with `npm run db:migrate` after configuring an isolated database.
5. Run `npm start`.
6. Check `GET /health` and connect an MCP client to `POST /mcp`.

## Current capabilities
- Stateless Streamable HTTP transport on `POST /mcp`.
- Public read-only `devflow_status` tool.
- MCP OAuth 2.1 discovery, CIMD authorization, PKCE consent/token flow and token revocation when configured.
- Authenticated `devflow_profile` tool.
- Read-only GitHub tools: `github_list_repositories`, `github_get_repository`, `github_get_file`, `github_list_directory`, `github_list_branches`, `github_list_pull_requests`, and `github_get_pull_request`.
- Each GitHub call uses the encrypted credential for the validated MCP user's own active GitHub connection.
- Near-expiry GitHub credentials are refreshed and rotated atomically.
- Bounded JSON request body, bounded API pagination, bounded file output and safe HTTP/API errors.
- Exact Host-header allowlist through `ALLOWED_HOSTS`.

## Explicit limitations
- Production HTTPS hostname and OAuth manifest endpoints are not configured; `mcp.json` remains a placeholder with `auth: none`.
- Live MySQL migration/rollback, real GitHub App authorization and live ChatGPT CIMD connection have not been verified.
- Existing-DevFlow-account linking, server-side browser-session revocation and write-enabled GitHub tools are pending.
- No repository write, branch creation, commit, PR creation or merge tool is exposed.
- Do not deploy as a production GitHub integration until database, provider, TLS, security and operational release gates are complete.

## Tests
Run `npm test`. Tests cover HTTP hardening, OAuth persistence, browser login, MCP OAuth discovery/PKCE/token lifecycle, per-user GitHub API credential selection, refresh rotation, pagination/input validation and safe API errors. GitHub Actions is the authoritative Node.js 22 test run.
