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
- GitHub browser login and linking via POST /auth/github/link.
- Current-session logout and revoke-all via POST /auth/logout and POST /auth/logout/all; both enforce CSRF.
- Persisted browser sessions store only SHA-256 session ID hashes; OAuth consent checks active server-side session state.
- Multiple GitHub identities per DevFlow user, with `github_list_connections` and approval-gated `github_set_primary_connection` for account selection.
- Read-only GitHub repository, file, directory, branch and PR tools.
- Approval-gated github_create_branch, github_commit_files and github_create_pull_request. Writes are restricted to devflow/<slug> feature branches, use expected SHAs and non-force ref updates, and never merge PRs.
- Every repository operation uses the authenticated DevFlow user's selected primary encrypted GitHub credential; near-expiry credentials are refreshed and rotated atomically.
- Write tools require github:write plus GitHub App repository Contents read/write and Pull requests read/write permissions.

## Explicit limitations
- Live MySQL migration/rollback and real GitHub App permission tests remain pending.
- Browser logout does not revoke existing MCP OAuth bearer tokens; those are revoked through /oauth/revoke or expire after one hour.
- Production HTTPS hostname and OAuth manifest endpoints are not configured; mcp.json remains a placeholder with auth:none.
- Live MySQL migration/rollback, real GitHub App permissions and live ChatGPT CIMD have not been verified.
- No file deletion, force-push, default/protected branch updates or PR merge tools are exposed.
- Do not deploy as production-ready until database, provider, TLS, security and operational release gates are complete.

## Tests
Run npm test. GitHub Actions on Node.js 22 is the authoritative CI result.


### Security controls
- In-process fixed-window rate limits protect `/mcp` (120/minute), `/auth/*` (20/15 minutes) and `/oauth/*` (30/minute). Responses include standard rate-limit and retry headers. Limits use the socket peer address, not untrusted `X-Forwarded-For`.
- Security audit events record login/link/session actions, OAuth consent/token lifecycle and repository write outcomes. Audit metadata is allow-listed and excludes credentials, OAuth codes, session IDs and request bodies.
- The rate-limit store is per process. Multi-instance production deployments must replace it with a shared atomic store (for example Redis) before scaling horizontally.
