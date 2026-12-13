# Authentication implementation notes

GitHub browser sign-in, multi-identity linking and server-side browser-session lifecycle are implemented. DevFlow MCP OAuth 2.1 is implemented. MySQL 8 migrations/rollback and real database OAuth concurrency are CI-verified. Live GitHub App and production OAuth validation remain release gates.

## Browser OAuth endpoints
- GET /auth/github creates a one-time state and PKCE S256 pair, stores the state hash and encrypted verifier, then redirects to GitHub.
- GET /auth/github/callback verifies GitHub identity. Login resolves an existing linked identity or creates a DevFlow user; a new login receives a persisted browser session.
- POST /auth/github/link requires an active browser session and CSRF token. The one-time github_link state binds the OAuth callback to the existing DevFlow user.
- A GitHub identity already linked to another DevFlow user cannot be taken over.
- Multiple GitHub connections are supported. The original connection remains primary by default. `github_list_connections` lists linked identities and `github_set_primary_connection` promotes one after `github:write` consent and explicit approval.

## Browser session lifecycle
- HMAC-SHA256 signed cookie, HttpOnly, SameSite=Lax, Path=/, eight-hour expiry. Production uses the __Host- prefix and Secure.
- Separate readable CSRF cookie is bound to the signed session.
- The browser_sessions table stores only SHA-256 hashes of random session IDs, user ID, expiry and revocation time.
- Every protected browser action and OAuth consent checks both cookie integrity and the active server-side session record.
- POST /auth/logout revokes the current session; POST /auth/logout/all revokes all active sessions for the DevFlow user. Both require CSRF validation and clear browser cookies.
- Browser logout does not revoke MCP bearer tokens; use /oauth/revoke for those separately.

## MCP OAuth 2.1
When PUBLIC_BASE_URL, database settings and SESSION_SIGNING_KEY are configured, the server exposes resource metadata, authorization-server metadata, /oauth/authorize, /oauth/token and /oauth/revoke.
- Authorization codes and access tokens are stored as SHA-256 hashes.
- Access tokens are audience-bound, expire after one hour and are revocable.
- Supported scopes: github:read and github:write. The write scope is separately consented to by the developer.
- No MCP refresh token is issued; users reauthorize after expiry.

## GitHub credential lifecycle
- Access and refresh tokens are encrypted with AES-256-GCM using TOKEN_ENCRYPTION_KEY.
- Repository tools resolve only the is_primary GithubConnection for the validated MCP user. Primary selection is changed through a user-scoped API operation; tool arguments cannot select a user or token.
- Near-expiry credentials are refreshed server-side; refresh-token rotation uses compare-and-swap persistence.
- Revoking a GitHub connection erases encrypted token values.

## GitHub App permissions for writes
Configure the GitHub App with repository Contents read/write and Pull requests read/write permissions, then have the developer authorize the app. The github:write MCP scope alone does not grant GitHub permissions. GitHub may reject a write if the connected user cannot write to the selected repository.

## Verification boundaries
CI tests cover account linking, cross-user identity collision rejection, server-side session persistence/revocation, CSRF, OAuth metadata/PKCE/token lifecycle and per-user credential isolation. Real GitHub App permissions, production TLS/proxy and ChatGPT CIMD remain deployment gates. See `references/GITHUB_APP_SETUP.md` for the required live provider test.
