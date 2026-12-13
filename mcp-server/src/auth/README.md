# Authentication implementation notes

GitHub browser sign-in and the separate DevFlow MCP OAuth 2.1 authorization server are implemented and covered by mocked-provider tests. Live MySQL and production OAuth validation remain release gates.

## Browser endpoints
- `GET /auth/github`: creates a 10-minute one-time state and PKCE S256 pair, stores a SHA-256 state hash and AES-256-GCM encrypted verifier, then redirects to GitHub with the GitHub App `offline_access` scope. A validated relative `/oauth/authorize` return path is state-bound and resumed after sign-in.
- `GET /auth/github/callback`: atomically consumes state, checks callback binding, exchanges the code with PKCE, verifies identity through GitHub's authenticated `/user` endpoint, persists the account, and issues a signed browser session.
- Accounts are resolved only by immutable numeric GitHub user ID. Email and caller-supplied login are never used to merge identities.

## MCP OAuth 2.1
When `PUBLIC_BASE_URL`, database settings and `SESSION_SIGNING_KEY` are configured, the server exposes:
- `GET /.well-known/oauth-protected-resource` (RFC 9728).
- `GET /.well-known/oauth-authorization-server` (RFC 8414).
- `GET/POST /oauth/authorize`: ChatGPT CIMD validation, authenticated browser session, explicit consent and issuer-bound authorization response.
- `POST /oauth/token`: authorization-code exchange with exact redirect/resource/client binding and PKCE S256.
- `POST /oauth/revoke`: opaque bearer token revocation.

Authorization codes and access tokens are stored as SHA-256 hashes. Access tokens are audience-bound, expire after one hour, are revocable and support `github:read` only. No MCP refresh token is issued; users reauthorize after expiry.

## Session and CSRF
- HMAC-SHA256 signed session cookie, HttpOnly, SameSite=Lax, Path=/, eight-hour expiry. Production uses the `__Host-` prefix and Secure.
- Separate readable CSRF cookie is bound to the signed session. Authenticated state-changing handlers must validate it.
- Session payload contains only internal user ID, random session ID, CSRF nonce and timestamps. No GitHub token is sent to the browser.
- Production requires HTTPS. The local non-Secure cookie variant is development-only.

## GitHub credential lifecycle
- Access and refresh tokens are encrypted with AES-256-GCM using `TOKEN_ENCRYPTION_KEY`.
- Repository tools resolve `GithubConnection` using the validated MCP `userId`; tool arguments cannot select a user or token.
- Near-expiry GitHub access tokens are refreshed server-side. Refresh token rotation uses compare-and-swap persistence to reject stale concurrent refreshes.
- Revoking a GitHub connection erases encrypted token values. Full server-side browser-session revocation remains pending.

## Environment
MySQL: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`.
GitHub App: `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET`, exact `GITHUB_APP_CALLBACK_URL`.
Secrets: `TOKEN_ENCRYPTION_KEY` (base64 32-byte key) and independent `SESSION_SIGNING_KEY` (at least 32 random characters).
OAuth: `PUBLIC_BASE_URL` and optional exact `MCP_RESOURCE_URL`.

## Verification and boundaries
Tests cover encrypted PKCE verifier persistence, state/code replay rejection, session integrity/expiry, cookie flags, CSRF binding, OAuth metadata/PKCE/token lifecycle and GitHub repository API isolation/validation. Live MySQL migration/rollback, real GitHub App credentials, production TLS/proxy, ChatGPT CIMD and session revocation remain deployment gates.
