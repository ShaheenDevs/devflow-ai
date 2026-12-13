# Flutter + Stacked Starter

Verified against the architecture in `ShaheenDevs/edge_market_flutter`.

## Setup
1. Copy this folder into a new Flutter repository and rename the Dart package in `pubspec.yaml` and imports.
2. Install Flutter with Dart SDK `>=3.0.3 <4.0.0`.
3. Run `flutter pub get`.
4. Generate Stacked files: `dart run build_runner build --delete-conflicting-outputs`.
5. Run `flutter analyze`, `flutter test`, then `flutter run --dart-define=API_BASE_URL=https://api.example.com`.

## Architecture
- `lib/app/app.dart` is the source of truth for typed routes, service locator registrations, dialogs and bottom sheets.
- Generated `app.*.dart` files are outputs; never hand-edit them.
- Use `StackedView<ViewModel>`, `BaseViewModel`, `ViewModelWidget<ViewModel>`, services and Stacked navigation.
- Every screen has its own `widgets/` folder. Shared widgets live in `lib/ui/widgets/common/`.
- Helpers, validators, formatters and design constants live in `lib/ui/common/`.

Replace demo token storage with secure storage before production. Add feature-specific models/services and unit, widget and golden tests. Never commit secrets.
