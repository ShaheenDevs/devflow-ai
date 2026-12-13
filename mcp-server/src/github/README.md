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
