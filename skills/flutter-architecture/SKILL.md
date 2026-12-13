---
name: flutter-architecture
description: Build Flutter applications using the owner's full Stacked architecture and the inspected reference repository.
---

# Flutter Architecture

Read references/MASTER_PROMPT.md and references/flutter-standards.md first. Inspect both the Flutter reference and target project before coding.

## Mandatory architecture
- Use Stacked end-to-end, not only for ViewModel state. Follow the inspected versions and generators.
- Use View/ViewModel separation, BaseViewModel, StackedView, ViewModelWidget, service locator, dependency injection, Stacked services, Stacked routing/navigation, and relevant dialogs/bottom sheets/lifecycle facilities.
- Do not introduce competing state management or routing packages without explicit approval.
- Every screen has its own widgets/ folder. Shared app-wide widgets belong in the common widgets area.
- Search and reuse existing helper functions, extensions, validators, formatters, constants, and support files before adding new ones.
- Keep views widget-first and focused; avoid monolithic build methods and duplicated UI.
- Preserve existing project patterns, API handling, models, repositories, loading/error/empty/success states, and responsive behavior.

## Workflow
Analyze source structure and dependencies; plan feature files; implement models/services/repositories/ViewModels/views; add tests; run dart format, flutter analyze, and relevant tests where possible. Verify navigation and service registration. Update README with exact status, tests, blockers, and milestone commit. Never claim untested work is complete.
