# Authentication implementation notes

GitHub browser sign-in is wired to the provider and persistence layers. This is GitHub identity/session authentication only; the separate DevFlow MCP OAuth 2.1 authorization server is not yet implemented.

## Browser endpoints
- `GET /auth/github`: creates a 10-minute one-time state and PKCE S256 pair, stores a SHA-256 state hash and AES-256-GCM encrypted verifier, then redirects to GitHub with the GitHub App `offline_access` scope for expiring user tokens and refresh tokens. When MCP authorization initiated the login, a validated same-origin relative `/oauth/authorize` return path is persisted with the state and resumed after the callback.
- `GET /auth/github/callback`: atomically consumes state, checks callback binding and authorization result, exchanges the code with PKCE, verifies identity through GitHub's authenticated `/user` endpoint, persists the account, and issues a browser session.
- Accounts are linked only by immutable numeric GitHub user ID. Email and caller-supplied login are never used to merge identities.

## Session and CSRF
- HMAC-SHA256 signed session cookie, HttpOnly, SameSite=Lax, Path=/, eight-hour expiry. Production uses the `__Host-` prefix and Secure.
- Separate readable CSRF cookie is bound to the signed session. Authenticated state-changing handlers must compare it with the request CSRF header through `readBrowserSession`.
- Session payload is signed, not encrypted, and contains only internal user ID, random session ID, CSRF nonce and timestamps. No GitHub token is sent to the browser.
- Production requires HTTPS. The local non-Secure cookie variant is development-only.

## Environment
MySQL: DB_HOST, DB_PORT, DB_NAME, DB_USERNAME, DB_PASSWORD.
GitHub App: GITHUB_APP_CLIENT_ID, GITHUB_APP_CLIENT_SECRET, exact GITHUB_APP_CALLBACK_URL.
Secrets: TOKEN_ENCRYPTION_KEY (base64 32-byte key) and independent SESSION_SIGNING_KEY (at least 32 random characters).

## Verification and boundaries
Tests cover encrypted PKCE verifier persistence, state replay rejection, session integrity/expiry, cookie flags and CSRF binding. Live MySQL migration, real GitHub App credentials, production TLS/proxy and session revocation remain deployment gates.

MCP OAuth discovery/authorize/token endpoints, full account-link flow for an existing DevFlow identity, consent UI and GitHub repository tools remain pending. Do not advertise the service as production-ready or MCP-authenticated.


## MCP OAuth 2.1 authorization server
When `PUBLIC_BASE_URL`, database settings and `SESSION_SIGNING_KEY` are configured, the server exposes:
- `GET /.well-known/oauth-protected-resource` (RFC 9728).
- `GET /.well-known/oauth-authorization-server` (RFC 8414).
- `GET/POST /oauth/authorize`: CIMD client metadata validation, authenticated browser session, explicit consent and issuer-bound authorization response.
- `POST /oauth/token`: authorization-code exchange, exact redirect/resource/client binding and PKCE S256 verification.
- `POST /oauth/revoke`: opaque bearer token revocation.

The implementation supports ChatGPT CIMD metadata documents hosted at the documented `chatgpt.com` client metadata paths and public-client token authentication (`none`). Authorization codes and opaque access tokens are stored as SHA-256 hashes. Access tokens are audience-bound, scope-limited (`github:read` only), expire after one hour and are checked against persistent storage. No refresh token is issued; users reauthorize after expiry.

The resource server middleware helper is available for protected routes. The currently registered status tool remains public and no GitHub repository tool is enabled. Configure the exact canonical HTTPS `PUBLIC_BASE_URL` before using discovery; local HTTP is accepted only for localhost development.
