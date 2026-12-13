# DevFlow AI

DevFlow AI is a public-plugin project for developer workflows across Flutter and Node.js repositories, with per-user GitHub authorization. Its development behavior is governed by [references/MASTER_PROMPT.md](references/MASTER_PROMPT.md) and the platform standards beside it.

> **Current status:** Initial specification milestone committed. This repository contains plugin metadata, nine skill files, a fail-closed MCP server scaffold, documentation, and the owner's Master Prompt/Flutter/Node.js standards. It is not a deployed or published plugin. OAuth, production MCP transport, automated tests, hosting, package validation, and OpenAI submission remain pending.

## A. Project Overview

- **Name:** DevFlow AI
- **Purpose:** Help developers analyze, implement, test, document, and manage Flutter and Node.js projects through GitHub.
- **Distribution goal:** Public OpenAI plugin.
- **GitHub model:** Every developer authorizes their own GitHub account. Maintainer credentials must never be bundled or shared.
- **Flutter reference:** [ShaheenDevs/edge_market_flutter](https://github.com/ShaheenDevs/edge_market_flutter)
- **Backend reference:** [ShaheenDevs/edge_market_node_js](https://github.com/ShaheenDevs/edge_market_node_js)

### Technology and architecture

- Flutter/Dart using the full Stacked architecture: views, ViewModels, service locator, services, dependency injection, navigation/router, and relevant Stacked facilities.
- Every Flutter screen has a local `widgets/` directory. App-wide widgets are shared through the common widgets area. Existing helper/support files must be searched and reused.
- Backend: Node.js, JavaScript/CommonJS, Express, SQL, Sequelize, JWT where required.
- Offline storage: SQLite/Drift when justified by project requirements.
- Firebase/Supabase are not primary backend choices.
- MCP server: Node.js scaffold; production transport and OAuth not yet implemented.

## B. Features and Status

| Feature | Status |
|---|---|
| Public GitHub repository and initial package layout | [~] Scaffold committed; package validation pending |
| Owner's complete 10-section Master Prompt | ☒ Added to references |
| Additional Flutter widget/Stacked rules | ☒ Added to standards |
| Nine workflow skill files | [~] Initial versions committed; iterative validation pending |
| Plugin and MCP manifests | [~] Added with deployment placeholders |
| Per-user GitHub OAuth 2.1 | ☐ Pending |
| MCP Streamable HTTP transport | ☐ Pending |
| GitHub repository/file/PR tools | ☐ Pending |
| Per-user encrypted token storage and authorization | ☐ Pending |
| Flutter project template | ☐ Pending |
| Node.js backend template | ☐ Pending |
| Automated unit/integration/security tests | ☐ Pending |
| Production HTTPS hosting | ☐ Pending |
| ZIP packaging and OpenAI submission | ☐ Pending |

Status legend: ☒ Completed and tested; [~] Implemented but testing incomplete; ☐ Pending; [!] Blocked or requires a decision.

## C. Development Progress

| Feature | Status | Flutter | Backend | Testing |
|---|---|---|---|---|
| DevFlow AI repository scaffold | [~] | N/A | Scaffold | Not run |
| Owner standards and workflow | ☒ | Stacked/widget rules documented | Common workflow documented | Content reviewed |
| Skills package | [~] | Architecture/common widgets/helpers | Backend/project/GitHub skills | Not run |
| MCP server | ☐ | N/A | Fail-closed placeholder only | Not run |
| OAuth and token isolation | ☐ | N/A | Not implemented | Not run |
| Release package | ☐ | N/A | N/A | Not run |

## D. Completed Work

### Specification milestone
- Added the complete owner Master Prompt in `references/MASTER_PROMPT.md`.
- Added mandatory Flutter standards for full Stacked architecture, per-screen widgets folders, shared common widgets, and helper reuse.
- Added Node.js backend standards.
- Updated the Flutter architecture, common widgets, helper functions, and project developer skills to enforce these rules.
- Initial scaffold includes `plugin.json`, `mcp.json`, nine skills, security/privacy drafts, MCP server package, and fail-closed entry point.

### Reference repository baseline inspected so far
- Flutter reference uses Dart 3 and Stacked-oriented app structure with app, models, services, and UI areas; dependencies include Stacked/Stacked Services, HTTP, image picker, cached images, shared preferences, and test/build tooling.
- Backend reference uses CommonJS, Express 5, Sequelize 6, and MySQL, with controllers, routes, middleware, models, and migrations.
- **Important:** This is an initial structural/configuration inspection, not yet a complete source-level audit of every file. Before implementing a project feature, inspect the relevant reference modules and exact generator/API patterns.

## E. Pending Work

1. Complete deeper source-level audit of both reference repositories, including navigation, dependency registration, API clients, models, repositories, representative screens, backend validation/auth/database patterns, and tests.
2. Implement MCP Streamable HTTP transport and session handling.
3. Implement OAuth 2.1 for the MCP client and a separate per-developer GitHub OAuth authorization flow with PKCE/state.
4. Add encrypted per-user token storage, revocation, least-privilege scopes, and cross-user isolation tests.
5. Implement narrowly scoped GitHub tools with strict schemas, permissions, rate limits, and audit safety.
6. Populate Flutter and backend templates from verified/licensed patterns.
7. Add automated tests, CI, dependency/security scanning, and deployment instructions.
8. Replace placeholder HTTPS URLs with a production deployment; validate manifests and package format.
9. Finalize legally accurate privacy notice, security review, ZIP package, and OpenAI submission.

## F. API Documentation

No production DevFlow API is available yet.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | /health | None (scaffold) | Currently returns HTTP 503 not_ready |
| ALL | /mcp | Not configured | Currently returns HTTP 503 not_ready |

OAuth endpoints and GitHub tool contracts are pending implementation. Do not treat manifest example URLs as live endpoints.

## G. Database Documentation

No application database has been selected or implemented for DevFlow AI yet.

Planned data model may include user identity, OAuth client/session state, encrypted per-user GitHub credentials, and audit metadata. Select storage only after the OAuth/session design and deployment requirements are reviewed. Never store plaintext tokens.

## H. Installation and Setup

### Current scaffold
- Requires Node.js 20 or newer for the MCP server package.
- Copy `mcp-server/.env.example` to a local `.env` only when implementing/running the service; never commit real secrets.
- The current server is intentionally fail-closed and is not a functional MCP service yet.

### Flutter/backend templates
Not generated yet. They will be based on inspected reference repositories and the owner's standards.

### Tests
No automated test suite has been added or run for this scaffold yet.

## I. Known Issues and Limitations

- MCP endpoint deliberately responds 503 until production transport/auth are implemented.
- `mcp.json` contains placeholder hostnames and is not deployable as-is.
- Privacy notice is a draft, not a final legal notice.
- OAuth and per-user GitHub token isolation are not implemented.
- Reference repository inspection is not yet exhaustive.
- No package validation, hosting, security audit, or public listing has occurred.

## J. Development History

| Date | Milestone | Work | Tests | Commit |
|---|---|---|---|---|
| 2026-12-13 | Initial scaffold | Plugin metadata, docs, MCP fail-closed scaffold, skills and reference placeholders | Not run | See repository commit history |
| 2026-12-13 | Owner standards | Added complete Master Prompt, full Stacked/widget/helper rules, backend standards, and updated key skills | Content reviewed; software tests not applicable/not run | See repository commit history |

## Release checklist

- [ ] Deep reference source audit complete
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

Never represent this project as published or production-ready until each applicable release gate is actually complete.
