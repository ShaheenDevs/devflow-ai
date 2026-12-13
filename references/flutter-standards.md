# Flutter Development Standards

These standards are owner-approved and mandatory. See MASTER_PROMPT.md.

## Architecture: Stacked end-to-end
- Use Flutter/Dart, matching the reference repository's actual Stacked setup.
- Stacked is the full application architecture, not just a state-management choice.
- Use View/ViewModel separation, BaseViewModel, StackedView, ViewModelWidget, service locator, dependency injection, Stacked services, routing/navigation, and relevant dialogs, bottom sheets, lifecycle and generated route patterns as appropriate.
- Follow exact repository versions, generators, route conventions, and service registration style after inspecting source. Do not guess APIs.
- No competing state-management or routing packages without explicit owner approval.

## Screen and widget organization
- Every screen/feature view owns a local widgets/ directory for screen-specific components.
- App-wide reusable widgets live in the shared common widgets directory established by the repository.
- Build UI from small, reusable widgets. Avoid monolithic screen files and duplicate layouts.
- Search shared widgets before creating a new one. Promote local widgets to common only when genuinely reused.
- Preserve design tokens, spacing, typography, colors, responsive behavior, accessibility, and loading/error/empty/success states.

## Helpers and supporting files
- Search existing helper functions, extensions, validators, formatters, constants, mixins, and supporting files before adding new code.
- Reuse existing behavior when contracts match. Avoid duplicate utility methods and speculative abstractions.
- Keep each helper focused and test it.

## Feature implementation
- Separate models, services, repositories, views, and ViewModels according to the inspected reference.
- Centralize API handling and dependency registration.
- Validate input, handle exceptions, and implement real actions; no fake buttons.
- Add local persistence/offline support only when requirements justify it. Use SQLite/Drift where suitable and app-private file storage.
- Main backend is the owner's Node.js API and SQL database. Firebase/Supabase are not primary backend choices.

## Quality gates
- Inspect reference repository and target project before coding.
- Run dart format, flutter analyze, and relevant Flutter tests when environment permits.
- Test navigation, dependency registration, loading/error/empty/success states, and feature flows.
- Record exact commands, outcomes, and blockers in README. Never mark untested features complete.
