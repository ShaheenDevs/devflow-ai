# DevFlow AI

DevFlow AI is a public-plugin project for developer workflows across Flutter and Node.js repositories, with per-user GitHub authorization. The authoritative development workflow is in references/MASTER_PROMPT.md.

> **Current status:** Owner standards and the focused source-level reference audit are committed. This repository is still a scaffold, not a deployed or published plugin. Production MCP transport, OAuth, GitHub tools, automated tests, templates, hosting, and OpenAI submission remain pending.

## A. Project Overview

- **Purpose:** Help developers analyze, implement, test, document, and manage Flutter and Node.js projects through GitHub.
- **Distribution goal:** Public OpenAI plugin.
- **GitHub model:** Every developer authorizes their own GitHub account; maintainer credentials are never bundled or shared.
- **Flutter reference:** https://github.com/ShaheenDevs/edge_market_flutter
- **Backend reference:** https://github.com/ShaheenDevs/edge_market_node_js

### Technology and architecture
- Flutter/Dart with the complete Stacked architecture: views, ViewModels, service locator, services, dependency injection, generated navigation/router, dialogs, bottom sheets, and lifecycle facilities.
- Every screen has a local widgets/ folder; app-wide widgets use the common widgets area. Existing helper/support files must be searched and reused.
- Backend: Node.js, JavaScript/CommonJS, Express, SQL, Sequelize, Sequelize CLI, and JWT where required.
- SQLite/Drift only when offline requirements justify it.
- Firebase/Supabase are not primary backend choices.
- MCP server scaffold uses Node.js; production transport/auth are not implemented.

## B. Features and Status

| Feature | Status |
|---|---|
| Public repository and initial package layout | [~] Scaffold committed; release validation pending |
| Owner's complete Master Prompt and personal standards | ☒ Committed |
| Full Stacked/widget/helper requirements | ☒ Committed |
| Focused source-level reference audit | ☒ Committed; see references/REFERENCE_AUDIT.md |
| Nine workflow skills | [~] Initial versions committed; validation and expansion pending |
| Plugin and MCP manifests | [~] Added with deployment placeholders |
| Per-user GitHub OAuth 2.1 | ☐ Pending |
| MCP Streamable HTTP transport | ☐ Pending |
| GitHub repository/file/PR tools | ☐ Pending |
| Encrypted per-user credential storage | ☐ Pending |
| Flutter and Node.js templates | ☐ Pending |
| Automated unit/integration/security tests | ☐ Pending |
| Production HTTPS hosting | ☐ Pending |
| ZIP packaging and OpenAI submission | ☐ Pending |

Status legend: ☒ Completed and tested; [~] Implemented but testing incomplete; ☐ Pending; [!] Blocked or requires a decision.

## C. Development Progress

| Feature | Status | Flutter | Backend | Testing |
|---|---|---|---|---|
| Repository/package scaffold | [~] | N/A | Scaffold | Not run |
| Owner standards | ☒ | Full Stacked/widget/helper rules | CommonJS/Express/Sequelize/security rules | Content reviewed |
| Reference source audit | ☒ | App bootstrap, generator, routing, services, sample view/tests inspected | Server, routes, auth, middleware, model/migration inspected | Static source review |
| Skills package | [~] | Architecture/common widgets/helpers | Backend/project/GitHub workflows | Not run |
| MCP transport and OAuth | ☐ | N/A | Not implemented | Not run |
| GitHub tool integration | ☐ | N/A | Not implemented | Not run |
| Release package | ☐ | N/A | N/A | Not run |

## D. Completed Work

### Milestone 1 — Owner standards
- Added the complete owner Master Prompt and mandatory Flutter addendum.
- Added full Stacked, per-screen widgets/, common widgets, and helper reuse rules.
- Added backend stack and security standards.
- Updated key workflow skills.

### Milestone 2 — Focused reference source audit
- Flutter: verified Dart/Stacked versions, @StackedApp source configuration, generated locator/router/dialog/bottom-sheet artifacts, app bootstrap, service locator, StackedView/BaseViewModel flow, API/auth services, common widget locations, and representative tests.
- Backend: verified CommonJS/Express/Sequelize stack, route mounting, controller/middleware/model/migration conventions, and configuration/test gaps.
- Recorded security issues in the reference backend that must not be copied: user-ID based token issuance, caller-controlled resource IDs, unsafe model serialization, and raw error exposure.
- Full findings: references/REFERENCE_AUDIT.md.

## E. Pending Work

1. Continue targeted inspection of remaining reference modules when each tool/template is implemented; this milestone is a focused audit, not exhaustive line-by-line certification.
2. Implement production MCP Streamable HTTP transport and protocol/session handling.
3. Implement MCP OAuth 2.1 and separate per-developer GitHub OAuth authorization with PKCE/state.
4. Add encrypted per-user token storage, revocation, least-privilege scopes, and cross-user isolation tests.
5. Implement narrowly scoped GitHub tools with strict schemas, permissions, rate limits, and audit safety.
6. Populate Flutter and backend templates using verified patterns and the owner's full rules.
7. Add automated tests, CI, dependency/security scanning, and deployment instructions.
8. Replace placeholder HTTPS URLs with a production deployment; validate manifests and package format.
9. Finalize privacy notice, security review, ZIP package, and OpenAI submission.

## F. API Documentation

No production DevFlow API is available yet.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | /health | None | Scaffold health endpoint; currently reports not_ready |
| ALL | /mcp | Not configured | Placeholder; returns HTTP 503 |
| OAuth | TBD | Not implemented | MCP and GitHub authorization endpoints pending |

Manifest URLs are placeholders, not live endpoints.

## G. Database Documentation

No production application database is implemented. Planned records may include user identity, OAuth client/session state, encrypted per-user GitHub credentials, and audit metadata. Final storage design depends on OAuth/session architecture. Plaintext tokens are prohibited.

## H. Installation and Setup

### Current scaffold
- Node.js 20+ is specified by the MCP server package.
- Environment sample: mcp-server/.env.example. Use dummy local values only; never commit real secrets.
- The current server intentionally fails closed and is not yet a functional MCP service.

### Templates
Flutter and backend starter templates are pending.

### Tests
No automated DevFlow server test suite has been run yet. Reference audit was a static source review only; it did not execute Flutter or backend tests.

## I. Known Issues and Limitations

- MCP endpoint is a fail-closed placeholder and returns HTTP 503.
- mcp.json contains placeholder hostnames.
- OAuth, token isolation, GitHub tools, and persistent storage are not implemented.
- Privacy notice is a draft.
- Reference backend has security weaknesses documented in references/REFERENCE_AUDIT.md; these are explicitly not approved patterns.
- Reference inspection was focused on architecture and representative modules, not exhaustive.
- No package validation, production hosting, security audit, or public listing has occurred.

## J. Development History

| Date | Milestone | Work | Tests | Commit |
|---|---|---|---|---|
| 2026-12-13 | Initial scaffold | Metadata, MCP fail-closed scaffold, docs, skills | Not run | See commit history |
| 2026-12-13 | Owner standards | Master Prompt, Flutter/Node standards, key skills | Content reviewed | See commit history |
| 2026-12-13 | Focused reference audit | Stacked generator/routing/service flow; backend route/auth/model/migration review; security cautions | Static source review; runtime tests not run | See commit history |

## Release checklist

- [x] Owner standards recorded
- [x] Focused reference architecture audit recorded
- [ ] MCP transport implemented and tested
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
