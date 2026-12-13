# GitHub adapter

All GitHub API calls use the authenticated server-side DevFlow user identity. Tool arguments cannot select a user, token, host, or arbitrary URL.

## Read-only repository tools

- `github_list_repositories`: repositories visible to the connected developer.
- `github_get_repository`: repository metadata and accessible permissions.
- `github_get_file`: UTF-8 file contents, capped at 512 KB.
- `github_list_directory`: directory entries.
- `github_list_branches`: branch names and commit SHAs.
- `github_list_pull_requests` and `github_get_pull_request`: PR metadata.

## Security and reliability

- The adapter looks up the active `GithubConnection` by the MCP-authenticated `userId`; it never accepts a user ID from tool arguments.
- GitHub access and refresh credentials are decrypted only server-side. Near-expiry access tokens are refreshed and rotated with compare-and-swap persistence.
- Requests use a fixed `https://api.github.com` origin, bounded timeouts, GitHub API version headers, bounded pagination and safe error messages.
- Repository names, paths, refs, pagination and PR numbers are validated. Path traversal, backslashes, control characters, arbitrary URLs and oversized file contents are rejected.
- Tool metadata requires `github:read`; each handler independently checks the authenticated identity and scope.
- Responses never include credentials. Write operations are intentionally not exposed in this milestone.

## Controlled write workflows

- `github_create_branch`: creates only a `devflow/<slug>` branch from a reviewed exact base SHA; existing branches are never overwritten.
- `github_commit_files`: adds/updates up to 20 UTF-8 files (128 KB each, 512 KB total) on a DevFlow feature branch only. Requires the expected head SHA and uses non-force ref updates. Default/protected branches are rejected.
- `github_create_pull_request`: opens a PR from a DevFlow feature branch; it never merges.
- All three require `github:write`, an explicit approval field, and MCP destructive-write annotations so compatible clients can present a confirmation step.
- GitHub App configuration must grant repository Contents read/write and Pull requests read/write permissions. If GitHub denies permission, the adapter fails closed. No direct pushes to default/protected branches, file deletion, force-push, PR merge, or arbitrary GitHub API URLs are supported.
