# MCP tools

## Registered tools

Public:
- `devflow_status`: public service capability/readiness information; no GitHub data.

OAuth-protected:
- `devflow_profile`: current DevFlow and linked GitHub profile; requires `github:read`.
- `github_list_repositories`: list repositories accessible to the connected developer.
- `github_get_repository`: read repository metadata.
- `github_get_file`: read a UTF-8 file (maximum 512 KB).
- `github_list_directory`: list directory entries.
- `github_list_branches`: list branches and commit SHAs.
- `github_list_pull_requests` and `github_get_pull_request`: read pull-request metadata.

## Tool requirements
Every tool needs a narrow description, strict JSON schema, per-tool OAuth security metadata, server-side authorization checks, bounded output, and positive/negative tests. GitHub tools use only the validated MCP identity's active encrypted connection. Do not expose a generic arbitrary GitHub API proxy.

Repository write workflows (branch creation, file commits, pull-request creation/merge) are intentionally not enabled. They require explicit user confirmation, diff review, permission checks, audit events and dedicated tests before registration.

## Controlled write tools

- `github_create_branch`, `github_commit_files`, and `github_create_pull_request` require OAuth `github:write`, explicit `approval: "APPROVE"`, and are marked non-read-only/destructive in MCP metadata.
- Writes are limited to `devflow/<slug>` feature branches. Commits require an expected branch SHA, bounded UTF-8 file changes, and non-force updates. Protected/default branches cannot be updated; PR creation never merges.
- Configure the GitHub App with repository Contents read/write and Pull requests read/write permissions before using these workflows.
