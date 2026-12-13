# DevFlow AI

Public plugin project for Flutter and Node.js developer workflows. Every developer connects their own GitHub account; maintainer credentials are never shared. See references/MASTER_PROMPT.md for the owner workflow.

> Current status: GitHub browser OAuth, MCP OAuth 2.1, per-user repository reads and approval-gated branch/commit/PR workflows are implemented. Live MySQL migrations, real GitHub App permission checks, ChatGPT CIMD and production HTTPS remain unverified.

## A. Project Overview
- Flutter/Dart: full Stacked architecture, Stacked routing/services/DI, widget-first UI, screen-local widgets/, shared common widgets and reusable helpers.
- Backend: Node.js, JavaScript/CommonJS, Express, SQL and Sequelize.
- MCP: Node.js 20+, Express 5, MCP TypeScript SDK v2, Zod 4 and stateless Streamable HTTP.
- Flutter reference: https://github.com/ShaheenDevs/edge_market_flutter
- Backend reference: https://github.com/ShaheenDevs/edge_market_node_js

## B. Features and Status
| Feature | Status |
|---|---|
| Owner standards and reference audits | ☒ Committed |
| MCP transport and public status | ☒ Implemented and CI-tested |
| GitHub App OAuth, PKCE, encryption and browser session | ☒ Implemented; live provider verification pending |
| MySQL/Sequelize OAuth models and migrations | [~] Live MySQL migration/rollback pending |
| MCP OAuth 2.1, CIMD, metadata, consent, PKCE and token/revoke | ☒ Implemented; live ChatGPT validation pending |
| Per-user GitHub repository/file/directory/branch/PR reads | ☒ Implemented and CI-tested |
| GitHub feature branch creation | ☒ Approval-gated; expected-base SHA |
| GitHub file commits | ☒ Approval-gated; bounded changes, expected-head SHA, non-force update |
| GitHub pull-request creation | ☒ Approval-gated; never merges |
| Existing DevFlow identity linking and server-side logout | ☐ Pending |
| Flutter and Node templates | ☐ Pending |
| Live GitHub App write-permission test | [!] Requires configured app permissions and test account |
| Production HTTPS hosting and public submission | ☐ Pending |

## C. Development Progress
| Milestone | Status | Verification |
|---|---|---|
| Owner standards and reference audit | ☒ | Reviewed |
| MCP baseline and OAuth | ☒ | CI passed |
| GitHub browser OAuth | ☒ | Mocked-provider CI passed |
| MCP OAuth 2.1 | ☒ | 32/32 baseline tests passed |
| GitHub repository reads | ☒ | CI passed |
| GitHub write automation | [~] | Latest CI verification pending |
| Production integration | [~] | Environment not configured |

## D. Completed Work
- Per-user repository reads: repositories, metadata, files, directories, branches and PRs.
- github_create_branch creates only devflow/<slug> from an exact reviewed base SHA.
- github_commit_files commits 1–20 UTF-8 additions/updates (128 KB/file, 512 KB total) to a DevFlow feature branch only. Requires expected head SHA and non-force ref update.
- github_create_pull_request opens a PR from a DevFlow feature branch; it never merges.
- Write tools require github:write, explicit approval input and MCP destructive-write annotations. Every operation uses the authenticated developer's encrypted credential.

## E. Pending Work
1. Verify the latest test suite and fix any failures.
2. Configure GitHub App repository Contents read/write and Pull requests read/write permissions; test against a dedicated repository.
3. Run Sequelize migrations and rollback against isolated MySQL 8; add real-database isolation/concurrency tests.
4. Implement existing-account linking and server-side session revocation/logout.
5. Validate live ChatGPT CIMD and MCP Inspector against a deployed HTTPS issuer.
6. Add audit events, rate limits, monitoring and dependency/security review.
7. Build Flutter/backend templates from verified reference patterns.
8. Complete public package validation and OpenAI submission.

## F. API and Tool Documentation
| Tool | Access | Purpose |
|---|---|---|
| devflow_status | noauth | Public service status |
| devflow_profile | github:read | Connected profile |
| github_list_repositories / github_get_repository | github:read | Repository discovery/details |
| github_get_file / github_list_directory | github:read | Read repository contents |
| github_list_branches | github:read | Branch metadata |
| github_list_pull_requests / github_get_pull_request | github:read | PR metadata |
| github_create_branch | github:write + approval | Create feature branch from reviewed SHA |
| github_commit_files | github:write + approval | Bounded file changes to feature branch |
| github_create_pull_request | github:write + approval | Open PR; never merge |

OAuth endpoints include protected-resource metadata, authorization-server metadata, /oauth/authorize, /oauth/token and /oauth/revoke. mcp.json remains auth:none until a stable production HTTPS origin is selected.

## G. Database Documentation
MySQL + Sequelize models/migrations are under mcp-server/src/db. Tables include users, GitHub connections, OAuth states, authorization codes, access tokens and security audit events. State/code/access-token values are SHA-256 hashed; GitHub tokens and temporary PKCE verifiers are encrypted.

## H. Installation and Setup
- Requires Node.js 20+ and MySQL 8+ for authenticated features.
- In mcp-server: npm install, npm test, configure .env, npm run db:migrate, npm start.
- Configure GitHub App Client ID/secret/callback, token encryption key, session signing key, database and canonical PUBLIC_BASE_URL.
- Configure GitHub App repository Contents read/write and Pull requests read/write permissions. GitHub remains authoritative for the connected user's repository permissions.
- Never commit production secrets or paste them into chat.

## I. Known Issues and Limitations
- Live MySQL migrations, real GitHub App login/write permissions and live ChatGPT CIMD are unverified.
- Writes are limited to devflow/<slug> branches. Default/protected branch updates, file deletion, force-push and PR merge are not supported.
- MCP destructive-write annotations and github:write consent are required. Literal approval input is an additional safeguard, not a replacement for client-side approval UX.
- Existing-account linking and server-side browser-session revocation remain pending.
- No production deployment, external security audit or public listing has occurred.

## J. Development History
| Date | Milestone | Work | Verification |
|---|---|---|---|
| 2026-12-13 | Standards and reference audit | Master Prompt, Stacked and backend standards | Reviewed |
| 2026-12-13 | MCP/OAuth baseline | Transport, GitHub OAuth and MCP OAuth 2.1 | 32/32 baseline tests |
| 2026-12-13 | GitHub repository reads | Per-user repository/file/branch/PR reads | CI passed |
| 2026-12-13 | GitHub write automation | Approval-gated branch/commit/PR tools | Latest CI pending |

## Release Checklist
- [x] Owner standards and reference audit
- [x] MCP transport and OAuth authorization baseline
- [x] Per-user GitHub OAuth and encrypted credential lifecycle
- [x] Read-only repository/file/branch/PR tools
- [x] Approval-gated branch, file-commit and PR tools
- [ ] Latest GitHub Actions run passes
- [ ] Live MySQL migration/integration and rollback
- [ ] Live GitHub App read/write permission verification
- [ ] Existing-account linking and server-side session revocation
- [ ] Production HTTPS deployment and ChatGPT CIMD verification
- [ ] Security/privacy review and public submission

Never represent this project as production-ready until all release gates are complete.
