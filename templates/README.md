# DevFlow AI Templates

Starter projects are based on the verified patterns in `references/REFERENCE_AUDIT.md`.

## Available starters

- `flutter-project/`: full Stacked architecture with generated typed routing/service locator, View/ViewModel, ViewModelWidget, API service, common widgets/helpers, per-screen `widgets/`, dialog and bottom-sheet examples.
- `nodejs-backend/`: CommonJS Express 5, Sequelize, MySQL/PostgreSQL config, migrations, routes/controllers/middleware/models, JWT middleware, safe DTOs, error handling and Node's built-in test runner.

## Validation
CI runs Flutter stable dependency resolution, Stacked code generation, analyzer and tests. The Node starter is installed, syntax-checked, tested, and its Sequelize migration is applied and rolled back against MySQL 8.

## Safety and setup
Read each template's README before use. Templates contain placeholder settings only, no secrets or user data. The Flutter template requires build_runner generation before its generated imports compile. The Node template deliberately excludes signup/login and token issuance; integrate an approved identity provider before issuing JWTs.

These are starter baselines, not production certifications. Run dependency audits, security review and integration tests in the target environment before deployment.
