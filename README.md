# DevFlow AI

Public plugin project for Flutter and Node.js developer workflows. Each developer connects their own GitHub account; maintainer credentials are never shared. The permanent owner workflow is documented in references/MASTER_PROMPT.md.

> **Current status:** GitHub browser OAuth, MCP OAuth 2.1, per-user repository reads, approval-gated GitHub writes, multi-identity linking and server-side browser-session revocation are implemented and CI-tested. The OAuth discovery and authorization routes now mount at their canonical standard paths; integration tests verify root metadata URLs, single `/oauth` endpoint paths and rejection of doubled/prefixed paths. CI includes a high-severity npm dependency audit, clean lockfile-based `npm ci`, real MySQL 8 migration/rollback, OAuth concurrency, shared distributed rate-limit tests and liveness/readiness endpoint tests. All MCP, Flutter and Node.js jobs passed in [CI run 49362069199](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49362069199), including the OAuth routing regression test. Live GitHub App permissions, ChatGPT CIMD and production HTTPS remain unverified; see [GitHub App setup and verification](references/GITHUB_APP_SETUP.md).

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
| GitHub App OAuth, PKCE and encrypted credentials | ☒ Implemented; live provider verification pending |
| MCP OAuth 2.1, CIMD, metadata, consent, PKCE and token/revoke | ☒ Implemented; live ChatGPT validation pending |
| Per-user GitHub repository/file/directory/branch/PR reads | ☒ Implemented and CI-tested |
| Approval-gated branch, file commit and PR writes | ☒ Implemented and CI-tested |
| Link multiple GitHub identities to one DevFlow user | ☒ Implemented |
| List linked accounts and select primary repository identity | ☒ Implemented and CI-tested |
| Auth endpoint rate limits and security audit events | ☒ Implemented and CI-tested |
| Shared MySQL rate-limit counters across server instances | ☒ Atomic InnoDB upsert, hashed client keys, cleanup and fail-closed outage behavior; CI run 49301601673 |
| Liveness, readiness and health snapshot endpoints | ☒ Implemented and CI-tested; CI run 49302342789 |
| Production runtime configuration fail-fast validation | ☒ Required DB/GitHub credentials, encryption/session keys, HTTPS origins, callback and allowed host validation; 7 tests passed in CI run 49304192830 |
| Sequelize migration up/down behavior tests | ☒ Implemented and CI-tested |
| MySQL 8 migration, schema constraints and complete rollback | ☒ Passed CI run 49153705938 |
| Explicit Sequelize CLI migration path and status command | ☒ Implemented and CI-tested |
| CI npm high-severity dependency audit | ☒ Passed |
| Server-side browser session storage, logout and revoke-all | ☒ Implemented and CI-tested |
| npm v3 package lockfile and clean `npm ci` | ☒ Committed and CI-verified on Node.js 22/npm 10 |
| Flutter Stacked and Node.js/Express/Sequelize starter templates | ☒ Added; generation, analysis, tests, Node syntax and MySQL migration rollback passed CI |
| Live GitHub App read/write permission test | [!] Requires configured app permissions and test account |
| Production HTTPS hosting and public submission | ☐ Pending |

## C. Development Progress
| Milestone | Status | Verification |
|---|---|---|
| Owner standards and reference audit | ☒ | Reviewed |
| MCP baseline and OAuth | ☒ | CI passed |
| GitHub browser OAuth | ☒ | Mocked-provider CI passed |
| MCP OAuth 2.1 | ☒ | 32/32 baseline tests passed |
| GitHub repository reads and approval-gated writes | ☒ | CI tests passed |
| Account linking and browser-session lifecycle | ☒ | CI tests passed |
| GitHub connection management | ☒ | CI tests passed |
| Migration command reliability | ☒ | CI passed on commit 8a15280 |
| Dependency security gate | ☒ | [CI run](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49149684560) |
| MySQL 8 migrations and full rollback | ☒ | [CI run](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49153705938) |
| Reproducible npm dependency installation | ☒ | Lockfile committed; `npm ci` and audit passed in CI run 49155854070 |
| OAuth database concurrency tests | ☒ | MySQL 8 concurrent state/code consumption and refresh-token rotation passed in CI run 49155854070 |
| Shared distributed rate limiting | ☒ | 32 concurrent InnoDB counter increments, migration/rollback and fail-closed unit test passed in CI run 49301601673 |
| Liveness/readiness health endpoints | ☒ | Live/readiness/DB-failure tests and all MCP, Node and Flutter jobs passed in [CI run 49302342789](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49302342789) |
| Production startup configuration guard | ☒ | 7 runtime validation tests; all MCP, Node and Flutter jobs passed in [CI run 49304192830](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49304192830) |
| OAuth canonical route integration | ☒ | Root discovery metadata and canonical single-prefix authorization/token/revoke routes; regression test passed in [CI run 49362069199](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49362069199) |
| OAuth origin scheme validation | ☒ | Rejects non-HTTPS schemes and non-loopback HTTP while retaining localhost/IPv4/IPv6 loopback development; regression tests added |
| Flutter and Node templates | ☒ | Flutter generation/analyze/test and Node test/migration/rollback passed in CI run 49155854070 |
| Live GitHub App integration | [!] | Requires configured app permissions and test account |

## D. Completed Work
- Per-user repository reads: repositories, metadata, files, directories, branches and PRs.
- github_create_branch creates only devflow/<slug> from an exact reviewed base SHA.
- github_commit_files commits 1–20 UTF-8 additions/updates (128 KB/file, 512 KB total) to a DevFlow feature branch only. Requires expected head SHA and non-force ref update.
- github_create_pull_request opens a PR from a DevFlow feature branch; it never merges.
- Write tools require github:write, explicit approval input and MCP destructive-write annotations.
- A DevFlow user can link additional GitHub identities through POST /auth/github/link. OAuth state binds the link attempt to the existing DevFlow user; an identity already linked to another user is rejected.
- The original GitHub identity remains primary by default. github_list_connections lists linked identities; github_set_primary_connection selects the account used by repository automation, with github:write and explicit approval.
- Browser sessions are stored by SHA-256 session-ID hash. POST /auth/logout revokes the current session; POST /auth/logout/all revokes every browser session for that DevFlow user. OAuth consent checks server-side session validity.
- Sequelize CLI migration scripts explicitly target mcp-server/src/db/migrations and provide a migration-status command; database credentials must be present in the process environment.
- CI runs clean `npm ci`, syntax checks, unit/mocked tests, npm audit and a MySQL 8 service integration suite. The integration suite applies all migrations, verifies schema/index/foreign-key behavior, concurrently races OAuth state consumption, authorization-code exchange, refresh-token rotation and shared rate-limit counter increments, checks identity/session constraints, then rolls all migrations back and confirms application tables are removed. The first live run exposed a foreign-key/index incompatibility; the migration was corrected and the full MySQL 8 suite subsequently passed.

## E. Pending Work
1. Configure and live-test GitHub App repository Contents read/write and Pull requests read/write permissions against a dedicated sandbox repository (see [setup guide](references/GITHUB_APP_SETUP.md)).
2. Validate live ChatGPT CIMD and MCP Inspector against a deployed HTTPS issuer.
3. Deploy with production secrets and configure external operational monitoring, alerting and deployed health probes; fail-fast startup validation and application health endpoints are implemented and CI-tested.
4. Complete public package validation and OpenAI submission.

## F. API and Tool Documentation
| Endpoint/tool | Access | Purpose |
|---|---|---|
| GET /health/live | Public | Process liveness check; returns 200 when the process is alive |
| GET /health/ready | Public | Readiness check; verifies configured database connectivity and returns 503 when unavailable |
| GET /health | Public | Health snapshot including database and capability status; returns 503 when a configured database is unavailable |
| GET /auth/github | Public OAuth start | Sign in with GitHub |
| POST /auth/github/link | Browser session + CSRF | Link another GitHub identity to current DevFlow user |
| GET /auth/github/callback | OAuth state | Complete sign-in or identity linking |
| POST /auth/logout | Browser session + CSRF | Revoke current browser session |
| POST /auth/logout/all | Browser session + CSRF | Revoke all browser sessions |
| devflow_status | noauth | Public service status |
| devflow_profile | github:read | Primary connected GitHub profile |
| github_list_repositories / github_get_repository | github:read | Repository discovery/details |
| github_get_file / github_list_directory | github:read | Read repository contents |
| github_list_branches | github:read | Branch metadata |
| github_list_pull_requests / github_get_pull_request | github:read | PR metadata |
| github_create_branch | github:write + approval | Create feature branch from reviewed SHA |
| github_commit_files | github:write + approval | Bounded file changes to feature branch |
| github_create_pull_request | github:write + approval | Open PR; never merge |
| github_list_connections | github:read | List linked GitHub identities |
| github_set_primary_connection | github:write + approval | Select repository automation identity |

OAuth endpoints include protected-resource metadata, authorization-server metadata, /oauth/authorize, /oauth/token and /oauth/revoke. mcp.json remains auth:none until a stable production HTTPS origin is selected.

## G. Database Documentation
MySQL + Sequelize models/migrations are under mcp-server/src/db. Tables include users, multiple github_connections per user, browser_sessions, OAuth states, authorization codes, access tokens and security audit events. Only hashes of session IDs, OAuth state, authorization codes and MCP access tokens are stored. GitHub tokens and temporary PKCE verifiers are encrypted. The primary GitHub connection is explicitly marked.

## H. Installation and Setup
- Requires Node.js 20+ and MySQL 8+ for authenticated features.
- In mcp-server: npm ci, npm audit --audit-level=high, npm test, npm run test:db, configure DB environment variables, npm run db:migrate:status, npm run db:migrate, npm start.
- Configure GitHub App Client ID/secret/callback, token encryption key, session signing key, database, canonical HTTPS PUBLIC_BASE_URL and MCP_RESOURCE_URL, and ALLOWED_HOSTS. Production startup validates the complete configuration and refuses to start if required values or origins are invalid.
- Configure GitHub App repository Contents read/write and Pull requests read/write permissions. GitHub remains authoritative for the connected user's repository permissions.
- Never commit production secrets or paste them into chat.

## I. Known Issues and Limitations
- MySQL 8 migration/rollback and concurrent OAuth single-use/refresh-rotation behavior pass CI. Production database operations, real GitHub App login/write permissions and live ChatGPT CIMD remain unverified.
- Repository automation uses the explicitly marked primary GitHub connection; the authenticated user can list and promote linked identities using dedicated MCP tools.
- Auth and MCP rate limits use shared MySQL atomic counters when the database is configured; local development without a database uses bounded in-memory counters. Rate-limit database failures return 503 rather than bypassing protection. Application endpoints `/health/live`, `/health/ready` and `/health` are implemented and CI-tested; external alerting, metrics and deployed health-probe configuration remain pending. Browser logout revokes browser sessions; it does not automatically revoke already-issued MCP OAuth access tokens. MCP tokens have their own revoke endpoint and one-hour expiry.
- The npm v3 package-lock.json is committed and clean `npm ci` installation passes CI.
- Writes are limited to devflow/<slug> branches. Default/protected branch updates, file deletion, force-push and PR merge are not supported.
- No production deployment, external security audit or public listing has occurred.

## J. Development History
| Date | Milestone | Work | Verification | Commit |
|---|---|---|---|---|
| 2026-12-13 | Standards and reference audit | Master Prompt, Stacked and backend standards | Reviewed | Earlier commits |
| 2026-12-13 | MCP/OAuth baseline | Transport, GitHub OAuth and MCP OAuth 2.1 | 32/32 baseline tests | Earlier commit |
| 2026-12-13 | GitHub repository automation | Per-user reads and approval-gated writes | CI tests passed | Earlier commit |
| 2026-12-13 | Account linking and session lifecycle | Multiple GitHub identities, hashed server sessions, logout/revoke-all | CI tests passed | `2851334` |
| 2026-12-13 | GitHub connection management | List linked accounts and select primary repository identity | CI tests passed | `8d0b4dc` |
| 2026-12-13 | Security hardening | Rate limits and security audit events | [CI run](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49145856532) | `56978fc` |
| 2026-12-13 | Migration safety tests | Migration ordering, schema operations and rollback guard | [CI run](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49146075479) | `085637a` |
| 2026-12-13 | Migration command reliability | Explicit Sequelize migration path, status command and regression test | [CI run](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49149260090) | `8a15280` |
| 2026-12-13 | Dependency security gate | npm audit and source/test syntax check | [CI run](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49149684560) | `be1cba5` |
| 2026-12-14 | MySQL 8 migration and rollback | Fixed FK/index migration ordering; added live MySQL schema, uniqueness, cascade and full rollback checks | [CI run](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49153705938) | `359f3c3` |
| 2026-12-14 | Reproducible dependencies | Generated npm v3 lockfile with Node.js 22/npm 10 and merged PR #1 | Clean `npm ci` and npm audit passed in [CI run](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49155854070) | `2e12258` |
| 2026-12-14 | OAuth concurrency | Raced single-use OAuth state, authorization-code consumption and refresh-token rotation against real InnoDB rows | [MySQL 8 integration passed](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49155854070) | `1d906de` |
| 2026-12-14 | Starter templates | Added Stacked Flutter and Express/Sequelize Node.js starters | [Flutter and Node template CI passed](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49155854070) | `1e15305` |
| 2026-12-14 | Distributed rate limiting | Added shared MySQL atomic counters, hashed keys, expiry cleanup and fail-closed behavior | [All CI jobs and 32-way MySQL counter concurrency passed](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49301601673) | `629ad88` |
| 2026-12-14 | Production runtime validation | Added fail-fast checks for production database, GitHub App, encryption/session keys, HTTPS origins, callback and allowed hosts | [All MCP, Flutter and Node.js jobs passed; seven runtime tests](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49304192830) | `247de90` |
| 2026-12-14 | OAuth route integration fix | Mounted OAuth discovery at root standard paths and authorization/token/revoke at canonical single-prefix paths; added route regression coverage | [All MCP, Flutter and Node.js jobs passed](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49362069199) | `001bff0` |
| 2026-12-16 | OAuth URL scheme hardening | Restrict non-HTTPS origins and callbacks to HTTP loopback; reject FTP/file and remote HTTP URLs | [All CI jobs passed](https://github.com/ShaheenDevs/devflow-ai/actions/runs/49742698437) | `31a1c47` |
| 2026-12-19 | GitHub callback URL hardening | Restrict callback URLs to HTTPS or explicit loopback HTTP; reject unsupported schemes, remote HTTP, credentials, query and fragments | Regression tests added; CI pending | Pending |

## Release Checklist
- [x] OAuth CIMD metadata response bounded to 32 KiB; malformed CSRF cookie decoding handled safely and regression-tested (CI pending)
- [x] Owner standards and reference audit
- [x] MCP transport and OAuth authorization baseline
- [x] Per-user GitHub OAuth and encrypted credential lifecycle
- [x] Read-only repository/file/branch/PR tools
- [x] Approval-gated branch, file-commit and PR tools
- [x] GitHub identity linking and browser-session revocation
- [x] MySQL 8 migration and complete rollback CI
- [x] Secondary GitHub connection listing and primary selection
- [x] Reproducible npm lockfile committed
- [x] Clean npm ci CI verification
- [x] OAuth concurrency integration tests
- [x] Liveness/readiness/health endpoints and CI verification
- [x] Production startup fail-fast validation and seven configuration tests
- [x] OAuth discovery and authorization endpoints mounted at canonical paths; integration regression test passed in CI
- [x] Flutter and Node.js starter templates added and CI-validated (Flutter generation/analyzer/tests; Node syntax/tests and MySQL migration/rollback)
- [ ] Live GitHub App read/write permission verification
- [ ] Production HTTPS deployment and ChatGPT CIMD verification
- [ ] External operational monitoring, alerting and deployed health probes
- [ ] Security/privacy review and public submission

Never represent this project as production-ready until all release gates are complete.
