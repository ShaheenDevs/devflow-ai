# Security Policy

## Reporting
Do not disclose vulnerabilities in public issues. Report them privately to the repository maintainers through GitHub's private vulnerability reporting feature, if enabled.

## Security requirements
- Use GitHub OAuth authorization code flow with PKCE and validated state.
- Store user tokens encrypted at rest; never log tokens or authorization codes.
- Bind every GitHub operation to the authenticated user's token and identity.
- Request only the minimum GitHub scopes required by the selected operation.
- Validate repository ownership/permissions and all tool arguments server-side.
- Apply rate limits, request size limits, secure cookies, HTTPS, and CSRF protections.
- Keep secrets in deployment secret storage; commit only placeholders in `.env.example`.

## Current status
This scaffold is not a production security assessment. OAuth, token storage, deployment hardening, and penetration testing remain release blockers.
