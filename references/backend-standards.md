# Node.js Backend Standards

These standards are owner-approved. See MASTER_PROMPT.md.

## Preferred stack
- Node.js, JavaScript, CommonJS.
- Express.js, MySQL or PostgreSQL, Sequelize ORM and Sequelize CLI.
- JWT authentication when authentication is required; dotenv; REST APIs.
- Follow actual patterns in https://github.com/ShaheenDevs/edge_market_node_js.
- Do not introduce TypeScript, NestJS, Prisma, MongoDB, Firebase, or Supabase as primary backend without explicit approval.

## Architecture and implementation
Inspect reference and target before coding. Preserve existing separation of routes, controllers, services (if present), models, middleware, validations, migrations, and configuration. Use Sequelize migrations, seeders where needed, validation, centralized error handling, authentication/authorization, and documented REST contracts.

## Security and operations
Never commit real credentials or .env files. Maintain .env.example with dummy values and ensure secrets are ignored. Validate and authorize at server boundaries. Test APIs, migrations, permissions, and error responses. Document setup, schema, APIs, known issues, and actual test status in README.
