# OAuth Architecture and Implementation Plan

Status: Design baseline only. No OAuth endpoint is implemented yet.

## 1. Two distinct authorization flows

DevFlow AI must not confuse these two independent flows.

### A. OpenAI host → DevFlow AI (MCP authorization)
ChatGPT/Codex is the OAuth client. DevFlow AI is the authorization server and MCP resource server.

Required behavior:
- Authorization Code flow with PKCE S256.
- Publish protected-resource metadata at /.well-known/oauth-protected-resource.
- Publish authorization-server metadata at /.well-known/oauth-authorization-server.
- Preserve the exact resource parameter through authorization and token exchange.
- Bind access tokens to the canonical MCP resource URL as audience.
- Validate token signature, issuer, audience, expiry/not-before, and scopes on every MCP request.
- Prefer Client ID Metadata Documents (CIMD) for client identification where supported; use Dynamic Client Registration (DCR) only when configured and required by the supported client integration.
- Return a WWW-Authenticate challenge with the resource_metadata parameter when protected tools are invoked without valid credentials.
- Declare per-tool securitySchemes: public capabilities use noauth; GitHub account/repository tools use oauth2 with explicit scopes. Do not rely only on server-wide defaults.
- Advertise only OAuth capabilities that are actually implemented and tested. Do not publish OAuth metadata or advertise OAuth in mcp.json before the authorization endpoints are operational.

### B. Developer → GitHub (per-user account authorization)
Each developer authorizes their own GitHub account separately.
- Prefer a GitHub App user authorization flow with least-privilege repository permissions, rather than broad classic OAuth scopes, if the required workflows are supported.
- Use state, PKCE where supported by the selected GitHub flow, exact callback allowlists, one-time authorization codes, and CSRF protection.
- Bind the resulting GitHub user identity and token to the authenticated DevFlow user record.
- Never accept a user ID, GitHub login, repository owner, or token in tool arguments as proof of identity.
- Every tool invocation resolves the current user's GitHub credential from validated server-side MCP identity.
- Support disconnect/revocation and token deletion.

## 2. User connection sequence

1. ChatGPT discovers DevFlow's protected-resource metadata.
2. ChatGPT starts MCP authorization-code + PKCE against DevFlow's authorization server.
3. The developer authenticates to DevFlow and consents to requested DevFlow scopes.
4. If no GitHub account is linked, the developer is directed through GitHub's per-user authorization flow.
5. DevFlow stores the GitHub credential encrypted and associates it with the authenticated DevFlow user.
6. DevFlow issues a short-lived, audience-bound MCP access token to ChatGPT.
7. Every tool call validates the MCP token, resolves the authenticated DevFlow user, loads only that user's GitHub credential, and checks GitHub repository permissions.
8. Revocation disconnects the GitHub credential and invalidates relevant DevFlow sessions/tokens.

## 3. Suggested persistence model

Use the owner's preferred Node.js/CommonJS, Express, Sequelize, and SQL stack. MySQL is the default because it matches the reference backend; PostgreSQL is acceptable if deployment dictates otherwise.

Initial logical tables (final columns/indexes require implementation review):
- users: stable internal DevFlow user ID and provider identity.
- oauth_clients: registered client metadata/redirect URIs if DCR is selected.
- oauth_authorization_codes: hashed, one-time codes; PKCE challenge; client; resource; scopes; user; expiry.
- oauth_access_tokens: hashed token identifiers or opaque token hashes; user; client; audience; scopes; expiry/revocation.
- github_connections: DevFlow user ID; GitHub account ID; encrypted access token; granted permissions/scopes; connection status; timestamps.
- oauth_states: hashed one-time state, flow type, PKCE verifier/challenge metadata, expiry.
- security_audit_events: event type, user ID, resource identifiers, timestamp, outcome; never tokens, codes, or repository content.

Never store plaintext access tokens or authorization codes. Use authenticated encryption (for example AES-256-GCM) with keys from a deployment secret manager, key versioning, rotation support, and strict separation between encryption keys and database contents.

## 4. Required environment configuration (names are provisional)

- PUBLIC_BASE_URL: canonical HTTPS MCP/authorization issuer base URL.
- DATABASE_URL or the owner's DB_HOST/DB_NAME/DB_USERNAME/DB_PASSWORD variables.
- TOKEN_ENCRYPTION_KEY: high-entropy key from secret storage; never committed.
- GITHUB_APP_ID and GITHUB_PRIVATE_KEY (if GitHub App is selected), or GitHub OAuth client ID/secret if a classic OAuth App is selected.
- SESSION_SIGNING_KEY: separate high-entropy secret.
- NODE_ENV and PORT.

Never ask the developer to paste production secrets into chat. Configure them directly in the hosting provider's secret manager.

## 5. Security acceptance tests

- Missing, malformed, expired, revoked, wrong-issuer, wrong-audience, and insufficient-scope MCP tokens are rejected.
- PKCE S256 mismatch, state mismatch/replay, authorization-code replay, redirect URI mismatch, and resource mismatch are rejected.
- User A cannot read, refresh, disconnect, or use User B's GitHub connection.
- Caller-supplied GitHub login/user/repository owner/token never changes authenticated identity.
- Repository access is checked against the connected user's actual GitHub permissions.
- Token encryption/decryption, key rotation, deletion, and log redaction are tested.
- OAuth endpoints use HTTPS in deployment and secure cookie/CSRF protections where browser sessions are used.

## 6. Deployment dependency

The exact public HTTPS hostname is required before callback URLs, issuer metadata, resource audience, and production mcp.json can be finalized. Register GitHub App/OAuth callback URLs only after the hostname is selected. Store credentials in deployment secrets, not in Git or chat.

## 7. Current implementation boundary

The MCP server currently exposes only a public, read-only status tool. It does not accept bearer tokens, connect to GitHub, store user records, or expose repository operations. The current mcp.json therefore correctly declares no authentication for this status-only phase. Switch to OAuth only after the complete authorization server, tool security schemes, token validation, and security tests are implemented.
