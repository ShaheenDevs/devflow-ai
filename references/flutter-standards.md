# Flutter Development Standards

Owner-approved mandatory standards. See MASTER_PROMPT.md and REFERENCE_AUDIT.md.

## Verified reference baseline
- Reference: https://github.com/ShaheenDevs/edge_market_flutter
- Dart SDK >=3.0.3 <4.0.0; stacked ^3.4.0; stacked_services ^1.1.0.
- Generator tooling: stacked_generator ^1.3.3 and build_runner ^2.4.5.
- Source-of-truth annotation: lib/app/app.dart with @StackedApp routes, dependencies, bottom sheets, and dialogs.
- Generated outputs: app.locator.dart, app.router.dart, app.bottomsheets.dart, app.dialogs.dart. Never hand-edit generated outputs.
- Bootstrap awaits setupLocator(), configures dialogs/bottom sheets, and uses StackedRouter with StackedService navigator key/observer.
- Existing shared UI: lib/ui/widgets/common; helpers/design constants: lib/ui/common.
- Reference tests use flutter_test, Mockito, golden_toolkit, service/ViewModel/widget-model tests, and shared test helpers.

## Full Stacked architecture
Use Stacked as the complete app architecture, not only state management:
- View/ViewModel separation, StackedView, BaseViewModel, ViewModelWidget.
- Stacked service locator and dependency registration.
- Stacked navigation/router with generated typed routes.
- Stacked dialogs, bottom sheets, lifecycle hooks, and other suitable Stacked facilities.
- Follow inspected package versions and generated conventions. No competing state management or router without owner approval.

## Screen and widget organization
- Every screen owns a local widgets/ directory for screen-specific components.
- Shared app-wide widgets belong in the common widgets directory.
- New work should use consistent widgets/ folder names even if legacy reference folders contain naming inconsistencies.
- Build UI from small reusable widgets; avoid monolithic build methods and duplicate UI.
- Search before creating shared widgets; promote local widgets only when genuinely reused.

## Helpers and services
Search existing helper functions, extensions, validators, formatters, constants, mixins, API clients, and supporting files before creating new ones. Keep API/data logic in services and model parsing in models. ViewModels coordinate services; views/widgets focus on presentation.

## Quality and improvement rules
Preserve the reference architecture, but do not blindly copy weak implementation details. Improve token lifecycle, API error handling, safe parsing, loading/error/empty/success states, responsive UI, and test coverage. Run dart format, flutter analyze, and relevant tests when available; record exact outcomes.
