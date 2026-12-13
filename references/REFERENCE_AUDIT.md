# Reference Repository Audit — Milestone 2

Audit date: 2026-12-13

This document records source-level patterns verified from the permanent reference repositories. It is a focused audit of architecture and representative modules, not a claim that every source file and endpoint has been exhaustively reviewed.

## 1. Flutter reference: ShaheenDevs/edge_market_flutter

### Verified stack
- Dart SDK constraint: >=3.0.3 <4.0.0.
- stacked: ^3.4.0; stacked_services: ^1.1.0.
- stacked_generator: ^1.3.3; build_runner: ^2.4.5.
- http: ^1.4.0; shared_preferences: ^2.5.3; image_picker: ^1.1.2; cached_network_image: ^3.4.1.
- Tests use flutter_test, Mockito, and golden_toolkit.

### Architecture and code flow
- lib/app/app.dart is the StackedApp annotation source of truth.
- @StackedApp declares MaterialRoute entries, LazySingleton dependencies, StackedBottomsheet registrations, and StackedDialog registrations.
- app.locator.dart, app.router.dart, app.bottomsheets.dart, and app.dialogs.dart are generated artifacts. New projects must modify the annotation source and regenerate; do not hand-edit generated files.
- lib/main.dart awaits setupLocator(), configures dialog and bottom-sheet UI, and starts MaterialApp with StackedRouter().onGenerateRoute, StackedService.navigatorKey, and routeObserver.
- View files extend StackedView<ViewModel>; ViewModels extend BaseViewModel.
- ViewModels resolve services from locator and delegate data operations to services.
- Services use a shared ApiService and typed models; the sample auth flow stores token/user in SharedPreferences.
- Shared UI components are under lib/ui/widgets/common; design constants/helpers are in lib/ui/common.
- Screen-local widgets appear under each screen folder (for example home/widgets and profile/widgets). Existing reference has inconsistent legacy names such as widgets.dart in some directories; new work should consistently use a real widgets/ directory per owner instruction.
- Tests include service tests, ViewModel tests, widget-model tests, golden tests, and shared mock registration helpers.

### Reuse guidance
Follow the annotation-driven Stacked generator flow, service locator registration, Stacked navigation, view/viewmodel separation, service-based API access, shared UI widgets, helper files, and test helper patterns. Use the owner's per-screen widgets/ rule consistently, even where legacy reference naming differs.

### Important quality cautions
The inspected ApiService uses a mutable token and SharedPreferences and has inconsistent token loading between HTTP methods; improve token lifecycle/error handling rather than copying blindly. The inspected HomeView builds a large screen tree and mixes inline presentation; new screens should split focused widgets into their local widgets/ directory. Treat these as opportunities to improve while preserving the overall code flow.

## 2. Node.js reference: ShaheenDevs/edge_market_node_js

### Verified stack and structure
- CommonJS JavaScript; Express ^5.1.0; Sequelize ^6.37.7; mysql2; dotenv; jsonwebtoken; bcryptjs; fastest-validator; multer.
- Root structure includes controllers/, middleware/, migrations/, models/, routes/, server.js, package.json, and package-lock.json.
- Routes are separated by feature and mounted through routes/main.js.
- Controllers handle request/response and call Sequelize models.
- check_auth middleware verifies JWT and attaches req.userData.
- Models are defined through Sequelize model factories and models/index.js loads and associates models.
- Sequelize CLI migration files exist.
- package.json currently has a placeholder test script that exits with an error.

### Configuration observations
- models/index.js expects config/config.json, but the tracked repository tree did not expose that file; .gitignore excludes config and .env.
- No .env.example was present in the inspected repository.
- server.js creates a Sequelize connection directly and calls sequelize.sync({ alter: true }) while migrations also exist. New projects should use documented environment configuration and migrations as the schema source of truth; avoid automatic alter sync in production.

### Security cautions — do not copy these patterns
The inspected auth code has several issues that must not be repeated in new work:
- getUser/:id is not protected by check_auth and returns a newly signed JWT based on a caller-supplied user ID.
- updateProfile uses an id from the request body instead of enforcing the authenticated req.userData.userId.
- The delete route is authenticated, but the controller deletes by the URL id without verifying it matches the authenticated user or an authorized admin.
- Sign-up response serializes the newly created user model; review and explicitly omit password hashes and other sensitive fields from every response.
- Some response bodies expose raw error.message and internal error details.
- Validation and status conventions are inconsistent (for example HTTP status and JSON status fields can disagree).

These are observations of the reference, not approved patterns. DevFlow templates and future project implementations must apply ownership checks, least privilege, safe response serialization, consistent status codes, and non-leaking errors.

## 3. DevFlow AI implementation rules derived from this audit

1. For Flutter, preserve the full Stacked architecture and generator-driven registration/routing. Use app.dart as source and generated artifacts only as outputs.
2. Keep each screen's widgets in its own widgets/ directory; shared components belong in ui/widgets/common (or the equivalent existing target path).
3. Search ui/common and existing services/helpers before adding duplicate constants, API clients, formatters, or utility functions.
4. For Node.js, retain CommonJS, Express, Sequelize, routes/controllers/middleware/models/migrations separation.
5. Prefer Sequelize CLI migrations; do not use sequelize.sync({ alter: true }) as a production migration strategy.
6. Enforce authenticated resource ownership using req.userData, serialize safe DTOs, validate inputs, and never expose password hashes or raw internal errors.
7. Add real test scripts and test coverage; the current reference backend's test script is only a placeholder.
8. Keep secrets in environment configuration; provide a safe .env.example with dummy values, never commit private config or credentials.

## 4. Audit scope and remaining checks

Reviewed: complete Flutter source tree inventory, pubspec, app bootstrap, Stacked annotation, generated locator/router patterns, representative home view/ViewModel, API/auth services, common widget and test helper; backend complete tracked tree inventory, package manifest, server bootstrap, route mounting, auth route/controller/middleware, model factory, migration, and ignore/config presence.

Not exhaustively reviewed: every Flutter screen/service/model/test implementation; every backend controller/route/model/migration; production runtime behavior; database schema in a live database; end-to-end mobile and API execution. These must be inspected as relevant to each implementation milestone.
