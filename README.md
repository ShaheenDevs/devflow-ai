# DevFlow AI

DevFlow AI is a public-plugin project for developer workflows across Flutter and Node.js repositories, with per-user GitHub authorization. The authoritative workflow is in references/MASTER_PROMPT.md.

> **Current status:** Owner standards, reference audit, OAuth design, stateless MCP Streamable HTTP, GitHub App OAuth provider helpers, PKCE utilities, AES-256-GCM encryption, and initial MySQL/Sequelize OAuth persistence schema are committed. GitHub Actions passes all 17 tests, including database model and configuration checks. The migration has not yet been run against a live MySQL instance. The server still exposes only a public read-only status tool. GitHub browser login/callback, encrypted PKCE verifier storage, signed browser sessions and CSRF binding are implemented; MCP OAuth endpoints remain pending. Database-backed state/code consumption, account persistence, credential rotation and disconnect primitives are implemented. Repository tools, production hosting and public submission remain pending.

## A. Project Overview
- **Purpose:** Analyze, implement, test, document, and manage Flutter and Node.js projects through GitHub.
- **Distribution goal:** Public OpenAI plugin.
- **GitHub model:** Each developer authorizes their own GitHub account; maintainer credentials are never shared.
- **Flutter reference:** https://github.com/ShaheenDevs/edge_market_flutter
- **Backend reference:** https://github.com/ShaheenDevs/edge_market_node_js

### Technology and architecture
- Flutter/Dart with full Stacked: views, ViewModels, service locator, services, dependency injection, generated router, dialogs, bottom sheets, and lifecycle facilities.
- Every screen owns a local widgets/ folder; app-wide widgets use common widgets. Reuse existing helpers/support files.
- Backend: Node.js, JavaScript/CommonJS, Express, SQL, Sequelize, Sequelize CLI, JWT where required.
- SQLite/Drift only where offline requirements justify it.
- MCP: Node.js 20+, Express 5, split MCP TypeScript SDK v2, Zod 4, stateless Streamable HTTP.

## B. Features and Status
| Feature | Status |
|---|---|
| Owner Master Prompt and standards | ☒ Committed |
| Focused Flutter/Node source audit | ☒ Committed |
| Nine workflow skills | [~] Initial versions committed |
| Stateless MCP HTTP transport and status tool | [~] Implemented; HTTP suite passes in CI |
| OAuth architecture | ☒ Documented; implementation continues |
| GitHub App OAuth provider helpers and PKCE | ☒ Implemented; 15 provider/crypto tests pass in CI |
| AES-256-GCM credential encryption primitives | ☒ Implemented; CI verified |
| Initial MySQL/Sequelize OAuth models and migration | ☒ Model tests pass in CI; live MySQL migration pending |
| GitHub browser OAuth login/callback and secure session | [~] Implemented; CI verification in progress; live DB/GitHub credentials pending |\n| MCP OAuth 2.1 authorization server | ☐ Pending |
| Persistent state/code consumption, PKCE and token lifecycle primitives | ☒ 23-test CI suite passes; live DB integration pending |
| GitHub account persistence, refresh rotation and disconnect primitives | ☒ Unit tests pass; live DB integration pending |
| GitHub repository/file/PR tools | ☐ Pending |
| Flutter and Node templates | ☐ Pending |
| CI syntax, HTTP/security and OAuth persistence tests | ☒ 23/23 tests pass |
| Production HTTPS hosting | [!] Domain/provider selection required |
| Public submission | ☐ Pending |

Status legend: ☒ Completed and verified; [~] Implemented but verification incomplete; ☐ Pending; [!] Blocked or needs a decision.

## C. Development Progress
| Milestone | Status | Scope | Verification |
|---|---|---|---|
| Owner standards | ☒ | Master Prompt and platform standards | Content reviewed |
| Reference audit | ☒ | Stacked and backend source review | Static source review |
| MCP baseline | ☒ | Stateless HTTP, status tool, health and error handling | 6 HTTP tests pass |
| CI and host security | ☒ | Node 22 checks, HTTP tests, Host-header allowlist | CI passed |
| OAuth primitives | ☒ | PKCE, AES-256-GCM, GitHub App code/refresh exchange, profile lookup | 15 tests pass |
| Database schema and OAuth persistence | [~] | Sequelize models/migration, one-time state/code, account persistence, rotation and disconnect | 28/28 CI tests pass; live DB migration pending |\n| GitHub browser OAuth | [~] | Login initiation, PKCE callback, account persistence, signed session and CSRF helper | Callback replay, unknown-state, encrypted PKCE and session/CSRF tests pass in CI; live GitHub/MySQL pending |

## D. Completed Work
- Recorded owner standards and focused reference source audit. Findings: references/REFERENCE_AUDIT.md.
- Added stateless Streamable HTTP at POST /mcp and public read-only devflow_status.
- Added GitHub Actions CI, Host-header allowlist, bounded HTTP timeouts, and safe error handling.
- Added PKCE, AES-256-GCM encryption/decryption, and GitHub App OAuth provider helpers.
- Added initial Sequelize models and reversible MySQL migration for users, GitHub connections, OAuth states, authorization codes, access-token hashes, and audit events.

## E. Pending Work
1. Run the Sequelize migration against an isolated MySQL test database and verify schema rollback.
2. Implement transactional one-time state consumption and PKCE verification in callback handlers.
3. Implement GitHub account linking, encrypted credential persistence, and atomic refresh-token rotation.
3. Implement MCP OAuth 2.1 discovery, authorization code + PKCE S256, resource binding, token validation, consent, and per-tool security schemes.
4. Add database-backed cross-user isolation, revocation, cleanup, and audit-redaction integration tests.
5. Select a public HTTPS hostname and hosting provider; configure GitHub App callback and deployment secrets.
6. Implement authenticated GitHub profile, repository discovery, file inspection, PR/issue, and carefully gated write tools.
7. Build Flutter/backend templates from verified reference patterns.
8. Add integration/security tests, dependency scanning, production hosting, privacy/security review, and public submission validation.

## F. API Documentation
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | /health | None | Readiness summary; GitHub OAuth remains unavailable |
| POST | /mcp | None in current status-only phase | Stateless MCP endpoint |
| GET/DELETE | /mcp | None | HTTP 405; stateless endpoint |\n| GET | /auth/github | None | Start GitHub App browser authorization (when DB and OAuth env are configured) |\n| GET | /auth/github/callback | OAuth state + PKCE | Verify GitHub callback, link numeric GitHub identity and issue browser session |
| OAuth | TBD | Not implemented | Discovery and authorization endpoints pending |

No private GitHub data or repository actions are available. mcp.json declares no authentication for the current status-only server.

## G. Database Documentation
MySQL + Sequelize schema is defined under mcp-server/src/db, with a reversible initial migration under src/db/migrations. Tables: users, github_connections, oauth_states, oauth_authorization_codes, oauth_access_tokens, and security_audit_events. Token values are encrypted; state/code/access-token values are hashed. Database runtime wiring and HTTP callback integration remain pending; persistence lifecycle primitives are implemented.

## H. Installation and Setup
- Requires Node.js 20+ and MySQL 8+.
- In mcp-server run npm install, npm test, then npm start.
- Configure MySQL values in mcp-server/.env; use a dedicated least-privilege database user.
- Run npm run db:migrate to create the OAuth schema.
- Set ALLOWED_HOSTS to exact comma-separated hostnames.
- Current status tool does not connect to GitHub.

## I. Known Issues and Limitations
- GitHub browser callback is wired, but MCP OAuth handlers and server-side session revocation are not implemented.
- MCP OAuth and GitHub per-user authorization are not production-ready.
- Only a public read-only status tool is exposed.
- Production HTTPS hostname/provider is not selected; mcp.json URL remains a placeholder.
- No committed lockfile yet; dependency resolution in CI is not pinned.
- Privacy notice is a draft; no production hosting, security audit, or public listing has occurred.

## J. Development History
| Date | Milestone | Work | Tests | Commit |
|---|---|---|---|---|
| 2026-12-13 | Owner standards | Master Prompt and platform standards | Content reviewed | See commit history |
| 2026-12-13 | Reference audit | Stacked and backend source review | Static review | See commit history |
| 2026-12-13 | MCP baseline | Stateless HTTP and status tool | HTTP tests passing in CI | See commit history |
| 2026-12-13 | OAuth primitives | PKCE, AES-256-GCM, GitHub App OAuth helpers | Passed: 15 tests | d2f84ea |
| 2026-12-13 | Database schema | Sequelize models and MySQL OAuth migration | 23 CI tests pass; live DB migration pending | See commit history |\n| 2026-12-13 | OAuth persistence | One-time state/code consumption, PKCE, account linking, refresh rotation, disconnect | 23 tests pass in CI | See commit history |

## Release checklist
- [x] Owner standards and reference audit recorded
- [x] MCP transport/status tool and six HTTP tests
- [x] OAuth provider/crypto primitives; 15 tests passed
- [~] MySQL models/config and migration; 23 CI tests pass, live MySQL migration pending
- [x] Persistent state/code consumption, PKCE, GitHub account linking, refresh rotation and disconnect primitives; 23 CI tests pass
- [ ] MCP OAuth 2.1 implemented and tested
- [ ] GitHub per-user authorization and token isolation verified
- [ ] GitHub tools implemented with least privilege
- [ ] Flutter and backend templates generated
- [ ] Security/privacy review complete
- [ ] Production deployment and package validated
- [ ] OpenAI submission sent and approval received

Never represent this project as published or production-ready until all release gates are complete.
