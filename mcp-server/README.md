# MCP Server

DevFlow AI uses Node.js, Express 5 and the split MCP TypeScript SDK v2 packages.

## Requirements and local run
- Node.js 20+ and npm; MySQL 8+ for authenticated OAuth and GitHub access.
- Configure the required environment variables from `.env.example` in your shell or deployment secret manager. The server and Sequelize CLI do not automatically load `.env` files. Production startup fails fast unless database credentials, GitHub App credentials, a canonical 32-byte base64 token encryption key, a 32-character session signing key, HTTPS public/resource origins, the exact same-origin GitHub callback URL and the public hostname in `ALLOWED_HOSTS` are valid. Validation errors list variable names only and never expose secret values. Set `ALLOWED_HOSTS` to include the public hostname and health-probe hostnames; terminate TLS at a trusted reverse proxy.
- From this directory run `npm install`, `npm test`, `npm run db:migrate:status`, `npm run db:migrate` (against an isolated database), then `npm start`.
- Migration scripts explicitly use `src/db/migrations`.
- Health probes: GET `/health/live` for process liveness, GET `/health/ready` for database readiness, and GET `/health` for a dependency/capability snapshot. Readiness and snapshot return HTTP 503 when a configured database is unavailable; public-only mode without a database reports `not_configured` and remains ready.
- MCP uses stateless Streamable HTTP at POST `/mcp`.

## Runtime configuration validation\n- `src/config/runtime.js` validates the production environment before the HTTP server starts. Incomplete or invalid production configuration is rejected rather than silently starting with partially enabled authentication.\n- Development mode remains usable for public-only status work without configuring a database or GitHub OAuth.\n- The runtime validation suite covers development mode, valid production configuration, missing database/GitHub credentials, invalid encryption/session keys, invalid HTTPS/callback origins, missing allowed hosts and invalid ports.\n- CI run [49304192830](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49304192830) passed all three repository jobs, including the seven runtime configuration tests.\n\n## Current capabilities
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

## Database migrations
- `npm run db:migrate:status` lists pending/applied migrations.
- `npm run db:migrate` applies migrations from `src/db/migrations`.
- `npm run db:migrate:undo` rolls back the latest migration; review rollback guards and take a backup first.
- Supply DB credentials through process environment variables; the CLI does not implicitly load `.env`.

## Explicit limitations
- MySQL 8 migration/rollback and concurrent OAuth persistence tests pass CI. Real GitHub App permission tests remain pending until the App, deployment secrets and sandbox test account are configured.
- Browser logout does not revoke existing MCP OAuth bearer tokens; those are revoked through /oauth/revoke or expire after one hour.
- Production HTTPS hostname and OAuth manifest endpoints are not configured; mcp.json remains a placeholder with auth:none.
- Live GitHub App permissions and live ChatGPT CIMD have not been verified. Follow `references/GITHUB_APP_SETUP.md` before enabling production OAuth.
- No file deletion, force-push, default/protected branch updates or PR merge tools are exposed.
- Do not deploy as production-ready until database, provider, TLS, security and operational release gates are complete.

## Tests
Run `npm test`. GitHub Actions on Node.js 22 is the authoritative CI result.

### Security controls
- Fixed-window rate limits protect `/mcp` (120/minute), `/auth/*` (20/15 minutes) and `/oauth/*` (30/minute). When MySQL is configured, atomic InnoDB counters are shared across server instances; client identifiers and scopes are SHA-256 hashed, stale buckets are cleaned up, and store failures fail closed with HTTP 503. Without a database, local public-only/development mode uses bounded in-memory counters and is not suitable for horizontally scaled production.
- Responses include standard rate-limit and retry headers. Limits use the socket peer address, not untrusted `X-Forwarded-For`.
- Security audit events record login/link/session actions, OAuth consent/token lifecycle and repository write outcomes. Audit metadata is allow-listed and excludes credentials, OAuth codes, session IDs and request bodies.
- Health routes are implemented and CI-tested; external metrics, alerting and deployment-specific probe configuration remain operational release tasks.
