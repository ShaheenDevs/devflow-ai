# Authentication implementation notes

The first provider and cryptography foundation is implemented, but no browser callback, database persistence, or MCP OAuth authorization server is enabled yet.

## Implemented primitives
- Cryptographically random URL-safe state and opaque values.
- PKCE S256 challenge generation and constant-time challenge comparison.
- AES-256-GCM authenticated encryption for credentials using a 32-byte base64 key.
- GitHub App web-authorization URL generation, authorization-code exchange with PKCE, refresh-token exchange, and minimal authenticated-user lookup.

## Required next steps
1. Persist hashed, single-use state and PKCE verifier server-side; enforce TTL, replay protection, and exact callback matching.
2. Persist DevFlow users and GitHub connections with Sequelize/MySQL; encrypt access and refresh tokens separately and atomically rotate refresh tokens.
3. Implement MCP OAuth 2.1, discovery, resource metadata, signed short-lived tokens, consent, and per-tool security schemes.
4. Bind repository tools to the validated DevFlow principal.
5. Add disconnect/revocation, audit events, key versioning/rotation, and database-backed cross-user isolation tests.

## Configuration
Use GITHUB_APP_CLIENT_ID, GITHUB_APP_CLIENT_SECRET, and GITHUB_APP_CALLBACK_URL from the deployment secret manager. TOKEN_ENCRYPTION_KEY must be a base64-encoded random 32-byte key. Do not commit credentials or paste them into chat.

These helpers are not a complete authentication flow and must not be exposed as a production login endpoint until persistence and replay protections are in place.
