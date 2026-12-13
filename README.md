# DevFlow AI

DevFlow AI is a public-plugin project for developer workflows across Flutter and Node.js repositories. Every developer connects their own GitHub account; maintainer credentials are never shared. The authoritative workflow is in `references/MASTER_PROMPT.md`.

> **Current status:** GitHub browser login/callback, encrypted PKCE verifier persistence, GitHub profile verification, per-GitHub-ID account persistence, signed browser sessions and CSRF validation helpers are implemented. GitHub Actions passes 28/28 tests. The live MySQL migration and real GitHub App credentials have not yet been verified. The MCP server still exposes only its public status tool: MCP OAuth 2.1, repository tools, production hosting and public submission remain pending.

## A. Project Overview
- **Purpose:** Analyze, implement, test, document, and manage Flutter and Node.js projects through GitHub.
- **Distribution goal:** Public OpenAI plugin.
- **Flutter reference:** https://github.com/ShaheenDevs/edge_market_flutter
- **Backend reference:** https://github.com/ShaheenDevs/edge_market_node_js

### Technology and architecture
- Flutter/Dart with full Stacked: views, ViewModels, service locator, services, dependency injection, generated router, dialogs, bottom sheets, and lifecycle facilities.
- Every screen owns a local `widgets/` folder; app-wide widgets use shared common widgets. Reuse existing helpers/support files.
- Backend: Node.js, JavaScript/CommonJS, Express, SQL, Sequelize and Sequelize CLI.
- MCP: Node.js 20+, Express 5, MCP TypeScript SDK v2, Zod 4, stateless Streamable HTTP.

## B. Features and Status
| Feature | Status |
|---|---|
| Owner Master Prompt and platform standards | ☒ Committed |
| Flutter/Node reference audit | ☒ Committed |
| Nine workflow skills | [~] Initial versions committed |
| Stateless MCP HTTP transport and public status tool | ☒ Implemented and CI-tested |
| GitHub App OAuth provider, PKCE and AES-256-GCM | ☒ Implemented |
| MySQL/Sequelize OAuth models and migrations | [~] Model tests pass; live MySQL migration pending |
| One-time OAuth state, PKCE verifier storage and replay protection | ☒ Implemented and tested |
| GitHub browser login initiation and callback | ☒ Implemented and tested with mocked provider |
| GitHub profile verification and numeric-ID account mapping | ☒ Implemented and tested |
| Signed browser session cookies and CSRF validation helper | ☒ Implemented and tested |
| MCP OAuth 2.1 authorization server | ☐ Pending |
| Full link flow for an already authenticated DevFlow identity | ☐ Pending |
| Session revocation/central logout | ☐ Pending |
| GitHub repository/file/PR tools | ☐ Pending |
| Flutter and Node templates | ☐ Pending |
| CI syntax, HTTP, persistence, callback and session tests | ☒ 28/28 pass |
| Live MySQL integration and production GitHub App verification | [!] Deployment/test environment required |
| Production HTTPS hosting and public submission | ☐ Pending |

Status legend: ☒ Completed and verified; [~] Implemented but verification incomplete; ☐ Pending; [!] Blocked or needs an environment/decision.

## C. Development Progress
| Milestone | Status | Scope | Verification |
|---|---|---|---|
| Owner standards and reference audit | ☒ | Master Prompt, Stacked and backend source review | Reviewed |
| MCP baseline and CI | ☒ | Stateless transport, status tool, host checks | CI passed |
| OAuth provider primitives | ☒ | GitHub App code/refresh exchange, PKCE and encryption | 15 tests |
| OAuth persistence | ☒ | Hashed state/code, one-time consumption, account persistence, refresh rotation and disconnect | Unit tests pass; live DB pending |
| GitHub browser OAuth | ☒ | Initiation, callback, encrypted verifier, profile lookup, session cookie and CSRF helper | Callback/replay, invalid-state, session and CSRF tests pass |
| Production integration | [~] | MySQL migration, real GitHub App, TLS/proxy and deployment secrets | Not run; environment not configured |

## D. Completed Work
- Recorded owner standards and focused reference audit in `references/REFERENCE_AUDIT.md`.
- Added stateless Streamable HTTP at `POST /mcp` and public read-only `devflow_status`.
- Added GitHub Actions CI, Host-header allowlist, bounded HTTP timeouts and safe error handling.
- Added GitHub App authorization URL, code exchange with PKCE, refresh-token exchange and authenticated profile lookup.
- Added AES-256-GCM encryption for GitHub credentials and temporary PKCE verifiers.
- Added Sequelize persistence for one-time state/code consumption, GitHub account identity, encrypted tokens, refresh rotation and disconnect.
- Added `GET /auth/github` and `GET /auth/github/callback`; callback consumes state once, verifies callback binding, exchanges the code, checks GitHub `/user`, maps account by immutable GitHub numeric ID and sets a signed browser session.
- GitHub App authorization requests `offline_access` to request expiring user access tokens and refresh tokens.

## E. Pending Work
1. Run the initial and follow-up Sequelize migrations against an isolated MySQL 8 database; verify rollback.
2. Add a full account-link flow for a developer who already has an authenticated DevFlow identity; current browser flow creates/resolves identity by GitHub numeric ID.
3. Implement session revocation/central logout and apply the CSRF/session middleware to future authenticated state-changing routes.
4. Implement MCP OAuth 2.1 discovery, authorization, token and revocation endpoints; enforce resource/audience binding and per-tool scopes.
5. Add real-database cross-user isolation, concurrent callback/replay, revocation, cleanup and audit-redaction integration tests.
6. Select a public HTTPS hostname/hosting provider and configure GitHub App callback and secrets in deployment secret storage.
7. Implement least-privilege GitHub repository, file, PR and issue tools.
8. Build Flutter/backend templates from verified reference patterns.
9. Complete security/privacy review, dependency scanning and public package submission validation.

## F. API Documentation
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | None | Service/MCP readiness; does not imply MCP OAuth is enabled |
| GET | `/auth/github` | None | Start GitHub App browser authorization when database and OAuth environment are configured |
| GET | `/auth/github/callback` | One-time OAuth state + PKCE | Verify GitHub callback, persist identity and issue browser session |
| POST | `/mcp` | None in current status-only phase | Stateless MCP endpoint |
| GET/DELETE | `/mcp` | None | HTTP 405; stateless endpoint |

The browser login is separate from ChatGPT-to-DevFlow MCP authorization. `mcp.json` correctly remains `auth: none` until the MCP OAuth 2.1 server and protected tool scopes are implemented.

## G. Database Documentation
MySQL + Sequelize models and reversible migrations are under `mcp-server/src/db`. Tables include users, GitHub connections, OAuth states, authorization codes, access tokens and security audit events. State/code values are hashed; GitHub tokens and the temporary PKCE verifier are encrypted. Runtime DB wiring and callback handlers are implemented, but live migrations and database integration tests remain pending.

## H. Installation and Setup
- Requires Node.js 20+ and MySQL 8+.
- In `mcp-server`, run `npm install`, `npm test`, then `npm start`.
- Configure database values in `mcp-server/.env`; use a dedicated least-privilege DB user.
- Run `npm run db:migrate` before enabling the browser OAuth routes.
- Configure `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET` and the exact `GITHUB_APP_CALLBACK_URL`.
- Generate `TOKEN_ENCRYPTION_KEY` with `openssl rand -base64 32`; generate an independent `SESSION_SIGNING_KEY` with `openssl rand -hex 32`.
- Set `ALLOWED_HOSTS` to exact comma-separated hostnames. Production must use HTTPS.
- Never store production secrets in Git or chat; use the hosting provider's secret manager.

## I. Known Issues and Limitations
- Browser flow tests use mocked Sequelize models and a mocked GitHub provider; no real GitHub authorization or live MySQL migration has been run.
- Browser sessions are signed and expire after eight hours; server-side session revocation/central logout is not yet implemented.
- CSRF validation helper is available; authenticated state-changing routes must use it when those routes are added.
- Full linking into an existing DevFlow identity, MCP OAuth 2.1 and repository tools are pending.
- Production hostname/provider is not selected; `mcp.json` URL remains a placeholder.
- No production hosting, external security audit or public listing has occurred.

## J. Development History
| Date | Milestone | Work | Verification | Commit |
|---|---|---|---|---|
| 2026-12-13 | Owner standards and reference audit | Project prompt, Stacked and backend standards | Reviewed | Earlier history |
| 2026-12-13 | MCP baseline | Stateless transport, status tool, HTTP hardening | CI passed | Earlier history |
| 2026-12-13 | OAuth primitives and persistence | PKCE, encryption, hashed state/code, account and token lifecycle | 23 tests passed before browser milestone | Earlier history |
| 2026-12-13 | GitHub browser OAuth | Login/callback, encrypted verifier, profile verification, signed session, CSRF helper | 28/28 CI tests pass | See latest commit |

## Release checklist
- [x] Owner standards and reference audit
- [x] MCP transport/status tool and HTTP security baseline
- [x] GitHub OAuth provider and cryptography primitives
- [x] OAuth persistence lifecycle primitives
- [x] GitHub browser callback, state replay protection and PKCE
- [x] Signed browser session and CSRF validation helper
- [ ] Live MySQL migration/integration and rollback
- [ ] Existing-DevFlow-account link flow and server-side session revocation
- [ ] MCP OAuth 2.1 implemented and tested
- [ ] GitHub repository tools implemented with least privilege
- [ ] Security/privacy review complete
- [ ] Production deployment and package validated
- [ ] OpenAI submission sent and approval received

Never represent this project as published or production-ready until all release gates are complete.
