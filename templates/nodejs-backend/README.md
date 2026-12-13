# Node.js + Express + Sequelize Starter

CommonJS REST API starter based on the audited Node reference's route/controller/model separation, with ownership and error-handling safeguards.

## Setup
1. Copy this directory into a new repository.
2. Use Node.js 20+, run `npm install`.
3. Copy `.env.example` to `.env` and set local credentials.
4. Generate a strong JWT secret: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.
5. Apply schema: `npm run db:migrate`.
6. Run tests: `npm test`; start: `npm run dev`.

## Structure
`routes/`, `controllers/`, `middleware/`, `models/`, `migrations/`, `config/`, and `test/` are separated by responsibility. Sequelize CLI migrations are the schema source of truth; do not use `sequelize.sync({ alter: true })` in production.

## API
- `GET /health`: liveness check.
- `GET /api/users/me`: authenticated current-user profile; identity comes from verified JWT `sub`.

No signup/login or token issuer is included. Integrate an approved identity provider before issuing JWTs. Restrict CORS to trusted origins before deployment. Never trust caller-provided IDs for ownership or serialize password hashes/raw errors.
