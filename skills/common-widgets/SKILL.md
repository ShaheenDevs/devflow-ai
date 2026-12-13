---
name: common-widgets
description: Build and maintain reusable app-wide Flutter widgets while keeping screen-specific widgets local to each screen.
---

# Common Widgets

1. Inspect the reference and target widget trees and existing shared widget directories before creating anything.
2. App-wide reusable widgets belong in the repository's common widgets directory (follow its exact naming/location).
3. Each screen owns a local widgets/ folder for components used only by that screen.
4. Search for equivalent widgets, styles, extensions, and helpers before implementation.
5. Keep widgets small, composable, configurable, responsive, accessible, and consistent with design tokens.
6. Handle relevant loading, empty, error, disabled, and success states.
7. Avoid duplicate widgets and premature promotion: move a screen widget into common only when genuinely reused.
8. Add/update widget tests for meaningful behavior and update README when part of a milestone.

Follow the owner's full Stacked architecture; do not move navigation or state responsibilities into ad-hoc widget-only patterns.
