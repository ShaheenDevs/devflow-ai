# Authentication implementation notes

GitHub browser sign-in and the DevFlow MCP OAuth 2.1 authorization server are implemented and covered by mocked-provider tests. Live MySQL and production OAuth validation remain release gates.

## Browser endpoints
- GET /auth/github creates a one-time state and PKCE S256 pair, stores the state hash and encrypted verifier, then redirects to GitHub with offline_access.
- GET /auth/github/callback consumes state once, verifies the GitHub /user identity and persists the account before issuing a signed browser session.
- Accounts are resolved only by immutable numeric GitHub user ID.

## MCP OAuth 2.1
When PUBLIC_BASE_URL, database settings and SESSION_SIGNING_KEY are configured, the server exposes resource metadata, authorization-server metadata, /oauth/authorize, /oauth/token and /oauth/revoke.
- Authorization codes and access tokens are stored as SHA-256 hashes.
- Access tokens are audience-bound, expire after one hour and are revocable.
- Supported scopes: github:read and github:write. The write scope is separately consented to by the developer.
- No MCP refresh token is issued; users reauthorize after expiry.

## Session and CSRF
- HMAC-SHA256 signed session cookie, HttpOnly, SameSite=Lax, Path=/, eight-hour expiry. Production uses the __Host- prefix and Secure.
- Separate readable CSRF cookie is bound to the signed session.
- Session payload contains only internal user ID, random session ID, CSRF nonce and timestamps. No GitHub token is sent to the browser.
- Server-side browser-session revocation remains pending.

## GitHub credential lifecycle
- Access and refresh tokens are encrypted with AES-256-GCM using TOKEN_ENCRYPTION_KEY.
- Repository tools resolve GithubConnection using the validated MCP userId; tool arguments cannot select a user or token.
- Near-expiry credentials are refreshed server-side; refresh-token rotation uses compare-and-swap persistence.
- Revoking a GitHub connection erases encrypted token values.

## GitHub App permissions for writes
Configure the GitHub App with repository Contents read/write and Pull requests read/write permissions, then have the developer authorize the app. The github:write MCP scope alone does not grant GitHub permissions. GitHub may reject a write if the connected user cannot write to the selected repository.

## Verification boundaries
Tests cover OAuth metadata/PKCE/token lifecycle, per-user credential isolation, input validation, write approval and expected-SHA checks. Live MySQL, real GitHub App permissions, production TLS/proxy, ChatGPT CIMD and session revocation remain deployment gates.
