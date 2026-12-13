# MySQL persistence

The initial Sequelize models and reversible schema migration define the DevFlow user identity, one GitHub connection per user, one-time OAuth state, MCP authorization codes/access-token hashes, and security audit events.

## Setup
1. Create a dedicated MySQL database and least-privilege application user.
2. Configure DB_HOST, DB_PORT, DB_NAME, DB_USERNAME, and DB_PASSWORD in the deployment secret manager.
3. Run npm run db:migrate from mcp-server.
4. Run npm run db:migrate:undo only in a controlled rollback procedure after backing up the database.

## Security boundaries
- GitHub access and refresh tokens are stored only in encrypted columns; never store plaintext tokens.
- OAuth state, authorization codes, and MCP access tokens are stored as hashes.
- OAuth state and authorization codes include expiry and consumed timestamps to support one-time-use enforcement.
- Unique constraints prevent duplicate GitHub identities and multiple GitHub connections for one DevFlow user.
- Audit metadata must be explicitly allowlisted and must never contain credentials, authorization codes, or repository file contents.

## Important limitation
The schema is in place, but callback handlers, state consumption transactions, atomic refresh-token rotation, and production database integration are not yet wired into request handling. Do not enable GitHub login or OAuth tools until those services and isolation tests are complete.
