# Authentication implementation notes

The authentication foundation includes provider and cryptography helpers plus database-backed OAuth lifecycle primitives. HTTP callbacks and MCP OAuth endpoints are not enabled yet.

## Implemented primitives
- Anonymous GitHub login state, plus user-bound GitHub-link and MCP-authorization states.
- SHA-256-only state and authorization-code persistence.
- Transactional conditional updates for one-time state and authorization-code consumption.
- Authorization codes bound to client ID, exact redirect URI, resource, short expiry, and PKCE S256.
- GitHub account persistence with AES-256-GCM encrypted access and refresh tokens.
- Compare-and-swap refresh rotation to reject stale concurrent refreshes.
- Disconnect revocation that erases encrypted credentials.

## Security properties
- GitHub login state can exist before a DevFlow user is created; this avoids a circular first-login dependency.
- State expires after 10 minutes; authorization codes expire after 5 minutes.
- A failed PKCE check consumes the authorization code, preventing verifier retries.
- Refresh rotation requires the previously observed encrypted refresh token to still match.
- Token material is never returned by persistence APIs and must never be written to audit logs.

## Not yet enabled
HTTP routes, cookie/session management, CSRF protections, MCP OAuth discovery, resource-bound access tokens, consent UI, and GitHub repository tools are not wired into the server. Do not advertise OAuth as available until full browser and MCP flows pass integration tests.
