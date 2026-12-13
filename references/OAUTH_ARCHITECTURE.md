# OAuth Architecture

Status: GitHub browser OAuth, multiple linked GitHub identities, server-side browser-session revocation and MCP OAuth 2.1 are implemented. MySQL 8 migration/rollback and database concurrency are CI-verified. Real GitHub App permissions, ChatGPT CIMD and production HTTPS remain pending.

## 1. OpenAI host → DevFlow AI
ChatGPT/Codex is the OAuth client. DevFlow AI is the authorization server and MCP resource server.
- Authorization Code with PKCE S256.
- Protected-resource metadata at /.well-known/oauth-protected-resource.
- Authorization-server metadata at /.well-known/oauth-authorization-server.
- Preserve the resource parameter and bind access tokens to the canonical MCP resource URL.
- Validate opaque bearer token hash, audience, expiry, revocation and scopes on every authenticated tool call.
- ChatGPT CIMD is supported for official ChatGPT metadata URL patterns; DCR is not implemented.
- Public status uses noauth; profile and GitHub reads require github:read; GitHub writes require github:write.
- Browser session logout and MCP bearer-token revocation are distinct lifecycles.

## 2. Developer → GitHub
Each developer authorizes their own GitHub account separately.
- Use state, PKCE S256, exact callback binding and one-time state consumption.
- First GitHub login creates or resolves a DevFlow identity by its immutable GitHub identity.
- POST /auth/github/link requires a current DevFlow browser session and CSRF token; its github_link state is bound to that DevFlow user.
- A GitHub identity cannot be linked to a different DevFlow user if already linked.
- Multiple GitHub connections are stored per DevFlow user. `github_list_connections` lists linked identities and `github_set_primary_connection` promotes a user-owned active identity with `github:write` consent and explicit approval. Repository calls always use the primary connection.
- GitHub tokens are encrypted and refresh tokens rotate with compare-and-swap persistence.

## 3. Browser sessions
- Random session IDs are signed into an HttpOnly cookie; only their SHA-256 hashes are stored in browser_sessions.
- Every protected browser action and OAuth consent validates signature, expiry, CSRF where required, and an unrevoked DB session row.
- POST /auth/logout revokes the current browser session.
- POST /auth/logout/all revokes all browser sessions for the authenticated DevFlow user.
- Browser logout does not revoke separately issued MCP OAuth access tokens.

## 4. Implemented GitHub tools
Read-only: github_list_repositories, github_get_repository, github_get_file, github_list_directory, github_list_branches, github_list_pull_requests and github_get_pull_request.

Write (all require github:write, explicit approval input and MCP destructive-write annotations):
- github_create_branch creates only devflow/<slug> from an exact base commit SHA; it does not overwrite an existing branch.
- github_commit_files commits 1–20 UTF-8 additions/updates to a DevFlow feature branch; maximum 128 KB/file and 512 KB total; requires exact expected branch SHA and uses a non-force update. Default/protected branches are blocked.
- github_create_pull_request opens a PR from a DevFlow feature branch; it never merges.

## 5. Security boundaries and remaining gates
- Fixed https://api.github.com origin; tool inputs cannot provide arbitrary URLs.
- Owner/repository, branch names, file paths, pagination, refs, output size and file counts are validated.
- No user ID, login, token or arbitrary API URL is accepted in tool arguments.
- No file deletion, force-push, direct default/protected branch updates or PR merge is exposed.
- Real GitHub App authorization with Contents and Pull requests read/write permissions (see `GITHUB_APP_SETUP.md`).
- Live ChatGPT CIMD and MCP Inspector validation.
- Production HTTPS hostname, exact callback and manifest OAuth URLs.
- Secondary GitHub connection selection/promotion, rate limits, audit monitoring and external security review.

Never store production secrets in Git or chat. Do not mark the integration production-ready before all release gates pass.
