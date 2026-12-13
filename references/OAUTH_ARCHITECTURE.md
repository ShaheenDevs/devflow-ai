# OAuth Architecture

Status: GitHub browser OAuth and MCP OAuth 2.1 authorization-server flow are implemented. Live MySQL, real ChatGPT CIMD and production HTTPS remain pending. Per-user repository read and approval-gated write operations are implemented.

## 1. OpenAI host → DevFlow AI
ChatGPT/Codex is the OAuth client. DevFlow AI is the authorization server and MCP resource server.
- Authorization Code with PKCE S256.
- Protected-resource metadata at /.well-known/oauth-protected-resource.
- Authorization-server metadata at /.well-known/oauth-authorization-server.
- Preserve the resource parameter and bind access tokens to the canonical MCP resource URL.
- Validate opaque bearer token hash, audience, expiry, revocation and scopes on every authenticated tool call.
- ChatGPT CIMD is supported for official ChatGPT metadata URL patterns; DCR is not implemented.
- Public status uses noauth; profile and GitHub reads require github:read; GitHub writes require github:write.

## 2. Developer → GitHub
Each developer authorizes their own GitHub account separately.
- Use state, PKCE S256, exact callback allowlists and one-time authorization codes.
- Bind GitHub identity and encrypted credentials to the authenticated DevFlow user.
- Never accept caller-supplied user IDs or tokens as proof of identity.
- Resolve every GitHub API call from validated server-side MCP identity.
- Refresh expiring credentials and atomically rotate refresh tokens.

## 3. Implemented GitHub tools
Read-only: github_list_repositories, github_get_repository, github_get_file, github_list_directory, github_list_branches, github_list_pull_requests and github_get_pull_request.

Write (all require github:write, explicit approval input and MCP destructive-write annotations):
- github_create_branch creates only devflow/<slug> from an exact base commit SHA; it does not overwrite an existing branch.
- github_commit_files commits 1–20 UTF-8 additions/updates to a DevFlow feature branch; maximum 128 KB/file and 512 KB total; requires exact expected branch SHA and uses a non-force update. Default/protected branches are blocked.
- github_create_pull_request opens a PR from a DevFlow feature branch; it never merges.

Configure GitHub App repository Contents read/write and Pull requests read/write permissions. The MCP github:write scope is separate from GitHub repository permissions; GitHub remains authoritative and may deny an operation.

## 4. Security boundaries
- Fixed https://api.github.com origin; tool inputs cannot provide arbitrary URLs.
- Owner/repository, branch names, file paths, pagination, refs, output size and file counts are validated.
- No user ID, login, token or arbitrary API URL is accepted in tool arguments.
- No file deletion, force-push, direct default/protected branch updates or PR merge is exposed.
- Write tools are marked readOnlyHint false and destructiveHint true; compatible clients can present a confirmation step. The required approval field is an additional safeguard, not a substitute for client approval UX.
- Each request resolves only the active encrypted GitHub connection for the authenticated MCP user.

## 5. Deployment and remaining gates
- Live MySQL migration/rollback and real database concurrency/isolation tests.
- Real GitHub App authorization with Contents and Pull requests read/write permissions.
- Live ChatGPT CIMD and MCP Inspector validation.
- Production HTTPS hostname, exact callback and manifest OAuth URLs.
- Existing DevFlow account linking, server-side browser-session revocation, rate limits, audit monitoring and security review.

Never store production secrets in Git or chat. Do not mark the integration production-ready before all release gates pass.
