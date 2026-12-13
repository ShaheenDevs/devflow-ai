# OAuth Architecture and Implementation Plan

Status: GitHub browser OAuth and MCP OAuth 2.1 authorization-server flow are implemented. Live MySQL, real ChatGPT CIMD and production HTTPS remain pending. Per-user read-only repository operations are implemented.

## 1. Two distinct authorization flows

### A. OpenAI host → DevFlow AI (MCP authorization)
ChatGPT/Codex is the OAuth client. DevFlow AI is the authorization server and MCP resource server.
- Authorization Code flow with PKCE S256.
- Protected-resource metadata at /.well-known/oauth-protected-resource.
- Authorization-server metadata at /.well-known/oauth-authorization-server.
- Preserve the exact resource parameter through authorization and token exchange.
- Bind access tokens to the canonical MCP resource URL as audience.
- Validate opaque bearer token hash, exact audience, expiry, revocation and scopes on every authenticated MCP tool call. Token records are checked against MySQL; they are not JWTs.
- ChatGPT CIMD is supported for the documented `https://chatgpt.com/oauth/client.json` and callback-specific metadata URLs; DCR is not implemented.
- Return a WWW-Authenticate challenge with resource_metadata for unauthenticated protected requests.
- Declare per-tool securitySchemes: public capabilities use noauth; GitHub tools use oauth2 with explicit `github:read` scope.
- Advertise only OAuth capabilities that are implemented and tested.

### B. Developer → GitHub (per-user account authorization)
Each developer authorizes their own GitHub account separately.
- Prefer a GitHub App user authorization flow with least-privilege repository permissions.
- Use state, PKCE S256, exact callback allowlists, one-time authorization codes, and CSRF protection.
- Bind GitHub user identity and token to the authenticated DevFlow user record.
- Never accept user ID, GitHub login, repository owner, or token in tool arguments as proof of identity. Repository owner/repo arguments identify a target only; GitHub authorization is evaluated using the authenticated user's token.
- Resolve every tool invocation's GitHub credential from validated server-side MCP identity.
- Support disconnect/revocation and token deletion.
- Request expiring user access tokens; encrypt access and refresh tokens. GitHub rotates refresh tokens, so replace the old token atomically. Require reauthorization when refresh fails or expires.

## 2. User connection sequence
1. ChatGPT discovers DevFlow's protected-resource metadata.
2. ChatGPT starts MCP authorization-code + PKCE against DevFlow.
3. The developer authenticates to DevFlow and consents to requested DevFlow scopes. If GitHub login is needed, the validated authorization request is resumed after login.
4. If no GitHub account is linked, the developer completes GitHub per-user authorization.
5. DevFlow stores encrypted GitHub credentials against the authenticated DevFlow user.
6. DevFlow issues a short-lived, audience-bound MCP access token.
7. Every tool call validates the MCP token, resolves the authenticated user, loads only that user's GitHub credential, and checks GitHub repository permissions.
8. Revocation disconnects the GitHub credential and invalidates relevant DevFlow sessions/tokens.

## 3. Suggested persistence model
Use Node.js, Express, Sequelize, and SQL. MySQL is the default because it matches the reference backend.
- users: stable internal DevFlow user ID and provider identity.
- oauth_clients: client metadata and redirect URIs if DCR is selected.
- oauth_authorization_codes: hashed one-time codes, PKCE challenge, client, resource, scopes, user, expiry.
- oauth_access_tokens: hashed token identifiers, user, client, audience, scopes, expiry/revocation.
- github_connections: DevFlow user ID, GitHub account ID, encrypted access/refresh tokens, permissions, expiries, connection status.
- oauth_states: hashed one-time state, flow type, user, PKCE reference, expiry, consumed timestamp.
- security_audit_events: event type, user ID, resource identifiers, timestamp, outcome; never tokens or source contents.

Never store plaintext credentials or authorization codes. Use AES-256-GCM with keys from deployment secret storage, key versioning, rotation support, and separation of keys from database contents.

## 4. Implemented provider primitives
Files: mcp-server/src/auth/crypto.js and mcp-server/src/github/oauth.js.
- Cryptographically random URL-safe values suitable for state and opaque identifiers.
- PKCE S256 challenge generation and constant-time challenge comparison.
- AES-256-GCM authenticated encryption using a base64-encoded 32-byte key.
- GitHub App authorization URL generation, authorization-code exchange with PKCE, refresh-token exchange, and minimal authenticated-user lookup.
- Provider errors are normalized; tokens and provider response bodies are not logged.

GitHub browser login, encrypted PKCE state, session cookies and database persistence are implemented separately. MCP OAuth routes are implemented in `mcp-server/src/auth/oauth-server.js`.

## 5. MCP OAuth implementation details
- RFC 9728 resource metadata and RFC 8414 authorization-server metadata are exposed at the root well-known paths.
- Authorization endpoint validates ChatGPT CIMD metadata and exact registered redirect URI, requires an authenticated browser session, displays explicit consent, and echoes `state` plus issuer `iss` on success/denial responses.
- Token endpoint consumes one-time authorization codes bound to client ID, redirect URI, resource and PKCE S256 verifier.
- Access tokens are cryptographically random opaque values; only SHA-256 hashes are stored. Tokens are one-hour, audience-bound and revocable.
- `devflow_profile` is an OAuth-protected read-only tool (`github:read`) and uses OpenAI profile metadata. `devflow_status` remains explicitly `noauth`.
- Only `github:read` is currently supported. No refresh token is issued; reauthorization is required after expiry.
- The bearer validator runs for every MCP POST carrying an access token; protected tool handlers enforce identity and scopes.

## 6. Read-only repository tools\nThe MCP server registers `github_list_repositories`, `github_get_repository`, `github_get_file`, `github_list_directory`, `github_list_branches`, `github_list_pull_requests`, and `github_get_pull_request`. Tool arguments never accept a GitHub token or arbitrary API URL. The adapter uses the fixed GitHub REST origin, bounded pagination/timeouts, path/ref validation, safe error mapping and a 512 KB text-file limit. It loads only the active `GithubConnection` for the authenticated MCP user and refreshes near-expiry credentials with atomic refresh-token rotation. No write tools are exposed.\n\n## 7. Required environment configuration
- PUBLIC_BASE_URL: canonical HTTPS MCP/authorization issuer base URL.
- DATABASE_URL or DB_HOST/DB_NAME/DB_USERNAME/DB_PASSWORD.
- TOKEN_ENCRYPTION_KEY: high-entropy base64-encoded 32-byte key from secret storage.
- GITHUB_APP_CLIENT_ID and GITHUB_APP_CLIENT_SECRET (GitHub App Client ID/Client Secret).
- GITHUB_APP_CALLBACK_URL: exact HTTPS callback registered in the GitHub App.
- SESSION_SIGNING_KEY: separate high-entropy secret.
- NODE_ENV and PORT.

Never ask the developer to paste production secrets into chat. Configure them in the hosting provider's secret manager.

## 8. Security acceptance tests
- Missing, malformed, expired, revoked, wrong-issuer, wrong-audience, and insufficient-scope MCP tokens are rejected.
- PKCE mismatch, state mismatch/replay, authorization-code replay, redirect mismatch, and resource mismatch are rejected.
- User A cannot read, refresh, disconnect, or use User B's GitHub connection.
- Caller-supplied GitHub login/user/repository owner/token never changes authenticated identity.
- Repository access is checked against the connected user's actual GitHub permissions.
- Encryption/decryption, tamper detection, key rotation, deletion, refresh-token rotation, and log redaction are tested.
- OAuth endpoints use HTTPS and secure browser-session/CSRF protections.

## 9. Deployment dependency
The exact public HTTPS hostname is required before callback URLs, issuer metadata, resource audience, and production mcp.json can be finalized. Register the GitHub App callback only after the hostname is selected. Store credentials in deployment secrets, not in Git or chat.

## 10. Current implementation boundary
The server exposes a public read-only status tool and an authenticated read-only profile tool. OAuth discovery, consent, authorization-code exchange, opaque access-token validation and revocation are implemented. `mcp.json` still declares `auth: none` because no stable public HTTPS hostname has been selected; update its OAuth URLs and `client.mode: cimd` only after deployment. Read-only GitHub repository tools are exposed and enforce per-user identity plus `github:read`. First-time GitHub sign-in resumes the original OAuth authorization request using a state-bound, validated relative return path. Live database and ChatGPT end-to-end validation remain release gates.
