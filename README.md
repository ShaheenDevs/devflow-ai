# DevFlow AI

DevFlow AI is a public-plugin project for developer workflows across Flutter and Node.js repositories, with per-user GitHub authorization. The authoritative workflow is in references/MASTER_PROMPT.md.

> **Current status:** Owner standards, reference audit, OAuth design, stateless MCP Streamable HTTP, GitHub App OAuth provider helpers, PKCE utilities, and authenticated credential encryption primitives are committed and CI-verified (15/15 tests). The server still exposes only a public read-only status tool. Browser callbacks, persistence, MCP OAuth, repository tools, production hosting, and public submission remain pending.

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
| GitHub App OAuth provider helpers and PKCE | ☒ Implemented; CI verified (15 tests) |
| AES-256-GCM credential encryption primitives | ☒ Implemented; CI verified |
| MCP OAuth 2.1 authorization server | ☐ Pending |
| Persistent single-use OAuth state and code storage | ☐ Pending |
| Encrypted per-user credential persistence | ☐ Pending |
| GitHub repository/file/PR tools | ☐ Pending |
| Flutter and Node templates | ☐ Pending |
| CI syntax and HTTP tests | ☒ First run passed (Node 22; six tests) |
| Host-header allowlist and HTTP timeouts | ☒ Implemented; CI verified |
| Production HTTPS hosting | [!] Domain/provider selection required |
| Public submission | ☐ Pending |

Status legend: ☒ Completed and verified; [~] Implemented but verification incomplete; ☐ Pending; [!] Blocked or needs a decision.

## C. Development Progress
| Milestone | Status | Scope | Verification |
|---|---|---|---|
| Owner standards | ☒ | Master Prompt, Flutter Stacked/widget/helper, Node standards | Content reviewed |
| Reference audit | ☒ | Stacked bootstrap/router/services/tests; backend routes/auth/models/migrations | Static source review |
| MCP baseline | [~] | Stateless HTTP, status tool, health and error handling | 6 HTTP tests pass in CI |
| OAuth design | ☒ | MCP and GitHub flows, token isolation, storage, security tests | Design review |
| CI and host security | ☒ | Node 22 checks, HTTP tests, Host-header allowlist | First workflow passed |
| OAuth primitives | ☒ | PKCE, AES-256-GCM, GitHub App code/refresh exchange, profile lookup | 15 tests pass in CI |

## D. Completed Work
- Recorded owner standards and focused reference source audit. Findings: references/REFERENCE_AUDIT.md.
- Added stateless Streamable HTTP at POST /mcp, public read-only devflow_status, health endpoint, body limit, safe errors, and shutdown handling.
- Added six passing HTTP tests and bounded HTTP server timeouts. GitHub Actions passed on Node.js 22.
- Added GitHub Actions CI using Node.js 22.
- Documented separate MCP OAuth and per-user GitHub authorization flows, PKCE, resource/audience checks, per-tool security schemes, token isolation, encryption, and revocation.
- Added crypto helpers for opaque values, PKCE S256, and AES-256-GCM encryption/decryption.
- Added GitHub App OAuth helpers for authorization URL generation, PKCE code exchange, refresh-token rotation, and authenticated-user lookup. These are provider primitives only, not a live callback or login flow.

## E. Pending Work
1. Review the passing OAuth primitive test run; continue with persistent state and database-backed account linking.
2. Implement hashed, expiring, one-time OAuth state and PKCE verifier persistence.
3. Implement MySQL + Sequelize migrations/models for users, GitHub connections, OAuth codes/tokens, and audit events.
4. Implement GitHub callback, account linking, atomic refresh-token rotation, disconnect/revocation, and cross-user isolation.
5. Implement MCP OAuth 2.1 discovery, authorization code + PKCE S256, resource binding, token validation, consent, and per-tool security schemes.
6. Select a public HTTPS hostname and hosting provider; configure GitHub App callback and secrets.
7. Implement authenticated GitHub profile, repository discovery, file inspection, PR/issue, and carefully gated write tools.
8. Build Flutter/backend templates from verified reference patterns.
9. Add integration/security tests, dependency scanning, production HTTPS hosting, and privacy/security review.
10. Validate package/manifests and submit for OpenAI review.

## F. API Documentation
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | /health | None | Readiness summary; GitHub OAuth remains unavailable |
| POST | /mcp | None in current status-only phase | Stateless MCP endpoint |
| GET/DELETE | /mcp | None | HTTP 405; stateless endpoint |
| OAuth | TBD | Not implemented | Discovery and authorization endpoints pending |

No private GitHub data or repository actions are available. mcp.json contains a placeholder HTTPS URL and declares no authentication for the current public status-only server.

## G. Database Documentation
No production database is implemented. The OAuth plan proposes MySQL + Sequelize by default, with users, OAuth clients/codes/tokens, GitHub connections, one-time states, and audit events. Plaintext credentials/codes are prohibited.

## H. Installation and Setup
- Requires Node.js 20+.
- In mcp-server run npm install, npm test, then npm start.
- Defaults to HOST=0.0.0.0 and PORT=3000. Set ALLOWED_HOSTS to exact comma-separated hostnames; local defaults are localhost, 127.0.0.1, and ::1.
- Health: GET /health. MCP: POST /mcp.
- OAuth helper configuration is documented in mcp-server/.env.example. Do not expose helpers as a live flow until state persistence and callback protections are implemented.
- Current status tool does not connect to GitHub.

## I. Known Issues and Limitations
- MCP OAuth and GitHub browser callback/persistent per-user authorization are not implemented.
- Only a public read-only status tool is exposed.
- OAuth state, refresh-token rotation, and GitHub connection persistence are not yet database-backed.
- Production HTTPS hostname/provider is not selected.
- mcp.json URL remains a placeholder.
- No lockfile yet; dependency resolution in CI is not pinned.
- Privacy notice is a draft.
- No production hosting, security audit, or public listing has occurred.

## J. Development History
| Date | Milestone | Work | Tests | Commit |
|---|---|---|---|---|
| 2026-12-13 | Owner standards | Master Prompt and platform standards | Content reviewed | See commit history |
| 2026-12-13 | Reference audit | Stacked and backend source review | Static review | See commit history |
| 2026-12-13 | MCP baseline | Stateless HTTP and status tool | HTTP tests passing in CI | See commit history |
| 2026-12-13 | OAuth design | Separate flows and security requirements | Design review | See commit history |
| 2026-12-13 | CI and host security | Node 22 workflow and Host-header allowlist | Passed: 6 tests | See commit history |
| 2026-12-13 | OAuth primitives | PKCE, AES-256-GCM, GitHub App OAuth helpers | 15 tests pass in CI | See commit history |

## Release checklist
- [x] Owner standards and reference audit recorded
- [~] MCP transport/status tool implemented; six HTTP tests pass in CI
- [x] OAuth architecture documented
- [x] CI workflow and Host-header allowlist; six tests and syntax checks passed
- [x] PKCE, encryption and GitHub App provider primitives; 15 tests passed
- [ ] Persistent state, users, GitHub connections, and atomic refresh-token rotation
- [ ] MCP OAuth 2.1 implemented and tested
- [ ] GitHub per-user authorization and token isolation verified
- [ ] GitHub tools implemented with least privilege
- [ ] Flutter and backend templates generated
- [ ] Security/privacy review complete
- [ ] Production deployment and package validated
- [ ] OpenAI submission sent and approval received

Never represent this project as published or production-ready until all release gates are complete.
