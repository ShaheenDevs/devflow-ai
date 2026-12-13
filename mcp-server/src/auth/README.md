# Authentication implementation notes

Implement an OAuth 2.1 authorization layer suitable for the MCP client and a separate GitHub OAuth authorization-code flow for the developer's GitHub account.

Required invariants:
1. Validate redirect URIs exactly; use PKCE S256 and single-use state.
2. Bind each MCP principal to one DevFlow user identity.
3. Store GitHub credentials encrypted with a managed key; support revocation and deletion.
4. Never share credentials across users, even when they access the same repository.
5. Check repository permissions on every write; default tools to read-only.
6. Never accept a GitHub username or token from model-controlled tool arguments as proof of identity.

Do not ship until this design is implemented, reviewed, and tested.
