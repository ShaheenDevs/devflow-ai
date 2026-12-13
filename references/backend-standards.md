# Node.js Backend Standards

Owner-approved mandatory standards. See MASTER_PROMPT.md and REFERENCE_AUDIT.md.

## Verified reference baseline
- Reference: https://github.com/ShaheenDevs/edge_market_node_js
- CommonJS JavaScript; Express ^5.1.0; Sequelize ^6.37.7; MySQL driver mysql2.
- Supporting dependencies include dotenv, jsonwebtoken, bcryptjs, fastest-validator, and multer.
- Preserve routes/, controllers/, middleware/, models/, migrations/, and server bootstrap separation.
- Sequelize models use model factory functions; models/index.js loads and associates model definitions.
- Feature routes are mounted through routes/main.js.
- Reference package test script is currently a placeholder that exits with failure; add real tests in new projects.

## Architecture
Use Node.js, JavaScript/CommonJS, Express, MySQL or PostgreSQL, Sequelize/Sequelize CLI, JWT where authentication is required, dotenv, and REST APIs. Do not introduce TypeScript, NestJS, Prisma, MongoDB, Firebase, or Supabase as primary backend without explicit approval.

## Database and configuration
Use Sequelize CLI migrations as the schema source of truth. Do not use sequelize.sync({ alter: true }) as a production schema migration strategy. Provide .env.example with dummy values; ignore real .env and private config. Never commit credentials.

## Security — mandatory improvements over reference
- Derive resource ownership from verified req.userData.userId, not caller-supplied body IDs.
- Check authorization for every read/update/delete and administrative action.
- Never issue a JWT merely because a caller supplies a user ID.
- Never serialize password hashes or sensitive model fields in API responses; use explicit safe response objects/DTOs.
- Do not expose raw internal error.message, SQL details, tokens, or stack traces to clients.
- Validate inputs and use consistent HTTP status codes and response envelopes.
- Test unauthorized access, cross-user access, validation failures, and error paths.

The reference contains patterns that should not be copied as-is; see REFERENCE_AUDIT.md for the concrete observations.
