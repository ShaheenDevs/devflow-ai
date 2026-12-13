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
