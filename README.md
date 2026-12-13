# DevFlow AI

DevFlow AI is a public-plugin project for developer workflows across Flutter and Node.js repositories, with per-user GitHub authorization. The authoritative workflow is in references/MASTER_PROMPT.md.

> **Current status:** Owner standards, reference audit, OAuth design, and a stateless MCP Streamable HTTP baseline are committed. The server exposes only a public read-only status tool. GitHub OAuth, repository tools, production hosting, and public submission remain pending. The current MCP HTTP test suite passes in GitHub Actions.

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
| OAuth architecture | ☒ Documented; implementation pending |
| MCP OAuth 2.1 and GitHub per-user authorization | ☐ Pending |
| Encrypted per-user credential storage | ☐ Pending |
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

## D. Completed Work

- Recorded owner standards and focused reference source audit. Findings: references/REFERENCE_AUDIT.md.
- Added stateless Streamable HTTP at POST /mcp, public read-only devflow_status, health endpoint, body limit, safe errors, and shutdown handling.
- Added six passing tests for health, valid/malformed Host-header rejection, unsupported methods, oversized payloads, and malformed JSON. Added bounded HTTP server timeouts. GitHub Actions passed on Node.js 22.
- Added GitHub Actions CI using Node.js 22.
- Documented separate MCP OAuth and per-user GitHub authorization flows, PKCE, resource/audience checks, per-tool security schemes, token isolation, encryption, and revocation in references/OAUTH_ARCHITECTURE.md.

## E. Pending Work

1. Review the first GitHub Actions run and fix any SDK/API or test failures.
2. Select a public HTTPS hostname and hosting provider.
3. Configure a GitHub App with least-privilege permissions and deployment secrets.
4. Implement MCP OAuth 2.1 discovery, authorization code + PKCE S256, resource binding, token validation, consent, and per-tool security schemes.
5. Implement separate GitHub per-user authorization, encrypted token storage, disconnect/revocation, and cross-user isolation.
6. Implement authenticated GitHub profile, repository discovery, file inspection, PR/issue, and carefully gated write tools.
7. Build Flutter/backend templates from verified reference patterns.
8. Add integration/security tests, dependency scanning, production HTTPS hosting, and privacy/security review.
9. Validate package/manifests and submit for OpenAI review.

## F. API Documentation

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | /health | None | Readiness summary; GitHub OAuth remains unimplemented |
| POST | /mcp | None in current status-only phase | Stateless MCP endpoint |
| GET/DELETE | /mcp | None | HTTP 405; stateless endpoint |
| OAuth | TBD | Not implemented | Discovery and authorization endpoints pending |

No private GitHub data or repository actions are available. mcp.json contains a placeholder HTTPS URL and declares no authentication for the current public status-only server. Do not switch to OAuth until the authorization server is implemented.

## G. Database Documentation

No production database is implemented. The OAuth plan proposes MySQL + Sequelize by default, with users, OAuth clients/codes/tokens, GitHub connections, one-time states, and audit events. Plaintext credentials/codes are prohibited.

## H. Installation and Setup

- Requires Node.js 20+.
- In mcp-server run npm install, npm test, then npm start.
- Defaults to HOST=0.0.0.0 and PORT=3000. Set ALLOWED_HOSTS to exact comma-separated hostnames; local defaults are localhost, 127.0.0.1, and ::1.
- Health: GET /health. MCP: POST /mcp.
- Current status tool does not connect to GitHub.

## I. Known Issues and Limitations

- MCP OAuth and GitHub per-user authorization are not implemented.
- Only a public read-only status tool is exposed.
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

## Release checklist
- [x] Owner standards and reference audit recorded
- [~] MCP transport/status tool implemented; six HTTP tests pass in CI
- [x] OAuth architecture documented
- [x] CI workflow and Host-header allowlist; six tests and syntax checks passed
- [ ] Public HTTPS hostname and hosting selected
- [ ] MCP OAuth 2.1 implemented and tested
- [ ] GitHub per-user authorization and token isolation verified
- [ ] GitHub tools implemented with least privilege
- [ ] Flutter and backend templates generated
- [ ] Security/privacy review complete
- [ ] Production deployment and package validated
- [ ] OpenAI submission sent and approval received

Never represent this project as published or production-ready until all release gates are complete.
