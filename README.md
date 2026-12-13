# DevFlow AI

DevFlow AI is a public-plugin project for developer workflows across Flutter and Node.js repositories, with per-user GitHub authorization. The authoritative development workflow is in references/MASTER_PROMPT.md.

> **Current status:** Owner standards, focused reference audit, and an initial stateless MCP Streamable HTTP server are committed. The server exposes only a public read-only status tool. GitHub OAuth, repository tools, persistent authorization, automated execution of tests, production hosting, and public submission remain pending.

## A. Project Overview

- **Purpose:** Help developers analyze, implement, test, document, and manage Flutter and Node.js projects through GitHub.
- **Distribution goal:** Public OpenAI plugin.
- **GitHub model:** Every developer authorizes their own GitHub account; maintainer credentials are never bundled or shared.
- **Flutter reference:** https://github.com/ShaheenDevs/edge_market_flutter
- **Backend reference:** https://github.com/ShaheenDevs/edge_market_node_js

### Technology and architecture
- Flutter/Dart with full Stacked architecture: views, ViewModels, service locator, services, dependency injection, generated navigation/router, dialogs, bottom sheets, and lifecycle facilities.
- Every screen has a local widgets/ folder; app-wide widgets use the common widgets area. Search/reuse existing helper/support files.
- Backend: Node.js, JavaScript/CommonJS, Express, SQL, Sequelize, Sequelize CLI, JWT where required.
- Offline storage: SQLite/Drift only when requirements justify it.
- Firebase/Supabase are not primary backend choices.
- MCP: Node.js 20+, Express 5, MCP TypeScript SDK v2 packages, Zod 4, stateless Streamable HTTP transport.

## B. Features and Status

| Feature | Status |
|---|---|
| Public repository and initial package layout | [~] Scaffold committed; release validation pending |
| Owner's complete Master Prompt and personal standards | ☒ Committed |
| Full Stacked/widget/helper requirements | ☒ Committed |
| Focused source-level reference audit | ☒ Committed |
| Nine workflow skills | [~] Initial versions committed; validation/expansion pending |
| Stateless MCP HTTP transport baseline | [~] Implemented; runtime/protocol tests not run |
| Public read-only status tool | [~] Implemented; integration test pending |
| Per-user GitHub OAuth 2.1 | ☐ Pending |
| MCP authorization server and discovery metadata | ☐ Pending |
| GitHub repository/file/PR tools | ☐ Pending |
| Encrypted per-user credential storage | ☐ Pending |
| Flutter and Node.js templates | ☐ Pending |
| Automated unit/integration/security tests | [~] Basic HTTP tests authored; not executed |
| Production HTTPS hosting | ☐ Pending |
| ZIP packaging and OpenAI submission | ☐ Pending |

Status legend: ☒ Completed and tested; [~] Implemented but testing incomplete; ☐ Pending; [!] Blocked or requires a decision.

## C. Development Progress

| Feature | Status | Flutter | Backend | Testing |
|---|---|---|---|---|
| Repository/package scaffold | [~] | N/A | Scaffold | Not run |
| Owner standards | ☒ | Full Stacked/widget/helper rules | CommonJS/Express/Sequelize/security rules | Content reviewed |
| Reference source audit | ☒ | Bootstrap, generator, routing, services, sample view/tests inspected | Server, routes, auth, middleware, model/migration inspected | Static source review |
| MCP server baseline | [~] | N/A | Stateless Streamable HTTP, public status tool | Tests authored, not run |
| OAuth and GitHub authorization | ☐ | N/A | Not implemented | Not run |
| GitHub tool integration | ☐ | N/A | Not implemented | Not run |
| Release package | ☐ | N/A | N/A | Not run |

## D. Completed Work

### Milestone 1 — Owner standards
- Added complete Master Prompt and mandatory Flutter addendum.
- Added full Stacked, per-screen widgets/, common widgets, helper reuse, and Node.js security standards.
- Updated key workflow skills.

### Milestone 2 — Focused reference source audit
- Flutter: verified Stacked versions, @StackedApp source configuration, generated locator/router/dialog/bottom-sheet artifacts, app bootstrap, service locator, StackedView/BaseViewModel flow, API/auth services, common widget locations, and representative tests.
- Backend: verified CommonJS/Express/Sequelize stack, route mounting, controller/middleware/model/migration conventions, configuration/test gaps, and auth weaknesses that must not be copied.
- Full findings: references/REFERENCE_AUDIT.md.

### Milestone 3 — MCP transport baseline
- Updated from the older monolithic MCP SDK v1 package to the current split v2 server and Node transport packages.
- Added a stateless Streamable HTTP transport endpoint at POST /mcp.
- Added a public, read-only devflow_status tool that reveals no user or repository data.
- Added health endpoint, request body limit, method rejection, safe error responses, and shutdown handling.
- Added Node.js built-in HTTP tests for health, method rejection, and oversized payload handling.
- GitHub operations intentionally remain disabled until per-user OAuth and token isolation exist.

## E. Pending Work

1. Execute dependency installation and current MCP tests in a Node.js 20+ environment; fix any SDK/API incompatibilities.
2. Implement MCP OAuth 2.1 authorization server or integrate an established identity provider; expose protected-resource and authorization-server discovery metadata, PKCE S256, issuer/audience validation, and resource binding.
3. Implement a separate per-developer GitHub OAuth authorization-code flow with PKCE/state and consent.
4. Add encrypted per-user token storage, revocation, least-privilege scopes, and cross-user isolation tests.
5. Implement authenticated GitHub profile, repository discovery, file inspection, PR/issue, and carefully gated write tools.
6. Populate Flutter and backend templates using verified patterns and the owner's full rules.
7. Add automated tests, CI, dependency/security scanning, and deployment instructions.
8. Configure production HTTPS hosting; validate manifests and package format.
9. Finalize privacy notice, security review, ZIP package, and OpenAI submission.

## F. API Documentation

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | /health | None | Health/readiness summary; reports GitHub OAuth as not implemented |
| POST | /mcp | None for the public status tool only | Stateless MCP Streamable HTTP endpoint |
| GET/DELETE | /mcp | None | Rejected with HTTP 405; endpoint is stateless |
| OAuth | TBD | Not implemented | MCP and GitHub authorization endpoints pending |

No private GitHub data or repository actions are available yet. Manifest host URLs remain placeholders.

## G. Database Documentation

No production application database is implemented. Planned records may include user identity, OAuth client/session state, encrypted per-user GitHub credentials, and audit metadata. Final storage design depends on OAuth/session architecture. Plaintext tokens are prohibited.

## H. Installation and Setup

### MCP server
- Requires Node.js 20+.
- Change directory to mcp-server.
- Run npm install.
- Run npm test.
- Run npm start.
- The service defaults to HOST=0.0.0.0 and PORT=3000; local development can set HOST=127.0.0.1.
- Health check: GET /health.
- MCP endpoint: POST /mcp.
- The current server only exposes public capability status. Do not connect real GitHub accounts or expect repository tools.

### Flutter/backend templates
Pending.

### Test status
HTTP test cases are authored but have not been executed because no package installation/runtime test was performed in this repository session. Do not describe them as passing.

## I. Known Issues and Limitations

- OAuth, token isolation, GitHub tools, and persistent storage are not implemented.
- MCP status tool is public and read-only; it does not prove production authorization readiness.
- mcp.json contains placeholder hostnames.
- Privacy notice is a draft.
- Reference backend weaknesses are documented in references/REFERENCE_AUDIT.md and are explicitly not approved patterns.
- No package validation, production hosting, security audit, or public listing has occurred.

## J. Development History

| Date | Milestone | Work | Tests | Commit |
|---|---|---|---|---|
| 2026-12-13 | Initial scaffold | Metadata, docs, MCP fail-closed scaffold, skills | Not run | See commit history |
| 2026-12-13 | Owner standards | Master Prompt, Flutter/Node standards, key skills | Content reviewed | See commit history |
| 2026-12-13 | Focused reference audit | Stacked flow and backend security/configuration review | Static source review | See commit history |
| 2026-12-13 | MCP transport baseline | Stateless Streamable HTTP, status tool, HTTP tests | Authored; not executed | See commit history |

## Release checklist

- [x] Owner standards recorded
- [x] Focused reference architecture audit recorded
- [~] Stateless MCP transport and public status tool implemented; runtime tests pending
- [ ] MCP OAuth 2.1 implemented and tested
- [ ] GitHub per-user OAuth/PKCE implemented and tested
- [ ] Encrypted token storage, revocation, and isolation verified
- [ ] GitHub tools implemented with least privilege
- [ ] Security/privacy review complete
- [ ] Flutter and backend templates generated
- [ ] CI and automated tests passing
- [ ] Production HTTPS deployment verified
- [ ] Manifests and ZIP package validated
- [ ] OpenAI submission sent and approval received

Never represent this project as published or production-ready until all applicable release gates are complete.
