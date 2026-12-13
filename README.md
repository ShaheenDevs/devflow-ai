# DevFlow AI

DevFlow AI is a public-plugin project for developer workflows across Flutter and Node.js repositories, with per-user GitHub authorization. The authoritative development workflow is in references/MASTER_PROMPT.md.

> **Current status:** Owner standards, focused reference audit, and a stateless MCP Streamable HTTP baseline are committed. Only a public read-only status tool is exposed. OAuth, GitHub tools, persistent authorization, executed tests, production hosting, and public submission remain pending.

## A. Project Overview

- **Purpose:** Help developers analyze, implement, test, document, and manage Flutter and Node.js projects through GitHub.
- **Distribution goal:** Public OpenAI plugin.
- **GitHub model:** Every developer authorizes their own GitHub account; maintainer credentials are never bundled or shared.
- **Flutter reference:** https://github.com/ShaheenDevs/edge_market_flutter
- **Backend reference:** https://github.com/ShaheenDevs/edge_market_node_js

### Technology and architecture
- Flutter/Dart with full Stacked architecture: views, ViewModels, service locator, services, dependency injection, generated navigation/router, dialogs, bottom sheets, and lifecycle facilities.
- Every screen has a local widgets/ folder; app-wide widgets use common widgets. Search/reuse existing helper/support files.
- Backend: Node.js, JavaScript/CommonJS, Express, SQL, Sequelize, Sequelize CLI, JWT where required.
- SQLite/Drift only when offline requirements justify it.
- Firebase/Supabase are not primary backend choices.
- MCP: Node.js 20+, Express 5, MCP TypeScript SDK v2, Zod 4, stateless Streamable HTTP.

## B. Features and Status

| Feature | Status |
|---|---|
| Public repository and initial package layout | [~] Scaffold committed; release validation pending |
| Owner's complete Master Prompt and personal standards | ☒ Committed |
| Focused source-level reference audit | ☒ Committed |
| Nine workflow skills | [~] Initial versions committed; validation/expansion pending |
| Stateless MCP HTTP transport | [~] Implemented; runtime/protocol tests not run |
| Public read-only status tool | [~] Implemented; integration test pending |
| OAuth architecture plan | ☒ Documented; implementation pending |
| MCP OAuth 2.1 | ☐ Pending |
| Per-user GitHub authorization | ☐ Pending |
| Encrypted per-user credential storage | ☐ Pending |
| GitHub repository/file/PR tools | ☐ Pending |
| Flutter and Node.js templates | ☐ Pending |
| Automated tests | [~] HTTP tests authored; not executed |
| Production HTTPS hosting | [!] Public hostname/provider required |
| ZIP packaging and OpenAI submission | ☐ Pending |

Status legend: ☒ Completed and tested; [~] Implemented but testing incomplete; ☐ Pending; [!] Blocked or requires a decision.

## C. Development Progress

| Feature | Status | Flutter | Backend | Testing |
|---|---|---|---|---|
| Owner standards | ☒ | Stacked/widget/helper rules | CommonJS/Express/Sequelize/security rules | Content reviewed |
| Reference source audit | ☒ | Stacked bootstrap/generator/routing/services/sample view/tests | Server/routes/auth/middleware/models/migration | Static source review |
| MCP transport baseline | [~] | N/A | Stateless HTTP + public status tool | Tests authored, not run |
| OAuth design | ☒ | N/A | Two-flow architecture and data model documented | Design review only |
| OAuth implementation | ☐ | N/A | Not implemented | Not run |
| GitHub tool integration | ☐ | N/A | Not implemented | Not run |
| Release package | ☐ | N/A | N/A | Not run |

## D. Completed Work

### Milestone 1 — Owner standards
- Added complete Master Prompt and mandatory Flutter addendum.
- Added full Stacked, per-screen widgets/, common widgets, helper reuse, and Node.js security standards.
- Updated key workflow skills.

### Milestone 2 — Focused reference source audit
- Verified Flutter Stacked generator, locator/router, service and ViewModel patterns.
- Verified backend CommonJS/Express/Sequelize patterns and documented security weaknesses not to copy.
- Full findings: references/REFERENCE_AUDIT.md.

### Milestone 3 — MCP transport baseline
- Updated to split MCP SDK v2 packages.
- Added stateless Streamable HTTP endpoint at POST /mcp and public read-only devflow_status tool.
- Added health endpoint, body limit, method rejection, safe error responses, shutdown handling, and HTTP tests.
- Tests are authored but not executed.

### Milestone 4 — OAuth design
- Documented the two independent flows: ChatGPT→DevFlow MCP OAuth and developer→GitHub account authorization.
- Defined PKCE/resource/audience/token checks, per-user token isolation, data model, deployment secrets, and security acceptance tests.
- Full plan: references/OAUTH_ARCHITECTURE.md.

## E. Pending Work

1. Execute npm install and npm test in Node.js 20+; fix any SDK/API incompatibilities.
2. Select the public HTTPS hostname and hosting provider. This is required to finalize issuer, resource audience, redirect URIs, and mcp.json.
3. Register/configure a GitHub App (preferred for least-privilege user authorization) or approved OAuth App, then store its credentials in hosting secrets.
4. Implement MCP OAuth 2.1 discovery, authorization code + PKCE S256, resource binding, token validation, and consent.
5. Implement separate GitHub per-user authorization, encrypted token storage, disconnect/revocation, and cross-user isolation.
6. Implement authenticated GitHub profile, repository discovery, file inspection, PR/issue, and carefully gated write tools.
7. Populate Flutter and backend templates from verified patterns.
8. Add CI, integration/security tests, dependency scanning, production HTTPS deployment, and privacy/security review.
9. Validate ZIP/manifests and submit for OpenAI review.

## F. API Documentation

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | /health | None | Reports MCP transport readiness and OAuth not implemented |
| POST | /mcp | None for public status tool only | Stateless MCP endpoint |
| GET/DELETE | /mcp | None | HTTP 405; stateless endpoint |
| OAuth | TBD | Not implemented | Discovery and authorization endpoints pending |

No private GitHub data or repository actions are available. Manifest hostnames are placeholders.

## G. Database Documentation

No database is implemented. The OAuth plan proposes MySQL + Sequelize by default (matching the reference) with users, OAuth clients/codes/tokens, GitHub connections, one-time states, and security audit events. Plaintext tokens/codes are prohibited. See references/OAUTH_ARCHITECTURE.md.

## H. Installation and Setup

### MCP server
- Requires Node.js 20+.
- In mcp-server run npm install, npm test, then npm start.
- Defaults to HOST=0.0.0.0 and PORT=3000; local development may set HOST=127.0.0.1.
- Health: GET /health. MCP: POST /mcp.
- Current tools do not connect to GitHub.

### Tests
HTTP tests have been authored but not executed in this repository session. No test is marked passing without execution.

## I. Known Issues and Limitations

- OAuth and per-user GitHub token isolation are not implemented.
- Only a public read-only status tool is exposed.
- Production HTTPS hostname/provider is not selected.
- mcp.json contains placeholder URLs.
- Privacy notice is a draft.
- Reference backend security weaknesses are documented and must not be copied.
- No package validation, production hosting, security audit, or public listing has occurred.

## J. Development History

| Date | Milestone | Work | Tests | Commit |
|---|---|---|---|---|
| 2026-12-13 | Owner standards | Master Prompt and platform standards | Content reviewed | See commit history |
| 2026-12-13 | Reference audit | Stacked and backend source patterns/security review | Static review | See commit history |
| 2026-12-13 | MCP transport | Stateless HTTP, status tool, HTTP test cases | Authored, not run | See commit history |
| 2026-12-13 | OAuth design | Two-flow model, storage, deployment and security requirements | Design only | See commit history |

## Release checklist
- [x] Owner standards recorded
- [x] Focused reference audit recorded
- [~] MCP transport/status tool implemented; runtime tests pending
- [x] OAuth architecture documented
- [ ] Public HTTPS hostname and hosting selected
- [ ] MCP OAuth 2.1 implemented and tested
- [ ] GitHub per-user authorization/PKCE implemented and tested
- [ ] Encrypted token storage, revocation, and isolation verified
- [ ] GitHub tools implemented with least privilege
- [ ] Flutter and backend templates generated
- [ ] CI and automated tests passing
- [ ] Security/privacy review complete
- [ ] Production deployment and package validated
- [ ] OpenAI submission sent and approval received

Never represent this project as published or production-ready until all applicable release gates are complete.
