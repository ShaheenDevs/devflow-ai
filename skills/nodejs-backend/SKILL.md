---
name: nodejs-backend
description: Implement Node.js backend features using the owner's CommonJS, Express, Sequelize conventions with explicit security improvements.
---

# Node.js Backend

Read references/MASTER_PROMPT.md, references/backend-standards.md, and references/REFERENCE_AUDIT.md. Inspect target and reference modules before coding.

- Use CommonJS JavaScript, Express, Sequelize, SQL, Sequelize CLI migrations, and the existing separation of routes/controllers/middleware/models.
- Keep route declarations in feature routers and mount them through the established main router.
- Use migrations as schema source of truth; avoid sequelize.sync({ alter: true }) in production.
- Keep configuration in environment variables; commit only dummy .env.example.
- Derive ownership from authenticated req.userData.userId; never trust caller-provided user IDs for authorization.
- Never issue tokens based only on a user ID, expose password hashes, or return raw internal errors.
- Validate requests, use consistent status codes, and return explicit safe response objects.
- Add real tests; test authentication, ownership boundaries, validation, error paths, and database behavior.
- Update README with exact API, schema, test, and known-issue status.
