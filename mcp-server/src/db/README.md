# MySQL persistence

DevFlow AI uses MySQL 8 with Sequelize models and ordered Sequelize CLI migrations.

## Schema

The migrations create:
- `users`: DevFlow identities rooted in a verified GitHub numeric user ID.
- `github_connections`: one or more GitHub identities per DevFlow user, with a primary-connection marker and encrypted credentials.
- `browser_sessions`: hashed browser-session identifiers with expiry and revocation.
- `oauth_states`: hashed one-time state, PKCE challenge, encrypted temporary verifier and validated return path.
- `oauth_authorization_codes`: hashed, short-lived, one-time authorization codes bound to client, redirect URI, resource and PKCE.
- `oauth_access_tokens`: hashed opaque MCP bearer tokens with audience, scopes, expiry and revocation.
- `security_audit_events`: allow-listed security event metadata.

## Setup and migration commands

Run commands from the `mcp-server/` directory:

1. Create a dedicated MySQL 8 database and least-privilege application user.
2. Supply `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME` and `DB_PASSWORD` through the process environment or deployment secret manager.
3. Run `npm run db:migrate:status` to inspect applied and pending migrations.
4. Run `npm run db:migrate` to apply pending migrations.
5. Use `npm run db:migrate:undo` only during a controlled rollback after taking a database backup.

The npm scripts explicitly point Sequelize CLI at `src/db/migrations`; the CLI default `migrations/` directory is not used. The CLI reads database credentials from the process environment. Do not assume that a local `.env` file is loaded automatically by Sequelize CLI.

## Security boundaries

- GitHub access and refresh tokens are stored only in encrypted columns; never store plaintext tokens.
- OAuth state, authorization codes, browser session IDs and MCP access tokens are stored as hashes. Temporary PKCE verifiers are encrypted.
- Unique constraints prevent duplicate GitHub identities; a user may link multiple GitHub connections.
- Audit metadata is allow-listed and must never contain credentials, authorization codes, session IDs, or repository file contents.

## Verification status

Migration up/down behavior is covered by mocked Sequelize QueryInterface tests in `npm test`. Those tests do not replace a live MySQL 8 integration run. Real schema application, rollback, transactional behavior and concurrent one-time-token consumption against MySQL remain release gates.
