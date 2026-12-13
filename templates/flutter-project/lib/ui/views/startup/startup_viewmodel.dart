import 'package:stacked/stacked.dart';
import 'package:stacked_services/stacked_services.dart';

import '../../../../app/app.bottomsheets.dart';
import '../../../../app/app.dialogs.dart';
import '../../../../app/app.locator.dart';
import '../../../../services/api_service.dart';

class StartupViewModel extends BaseViewModel {
  final _dialogService = locator<DialogService>();
  final _bottomSheetService = locator<BottomSheetService>();
  final _apiService = locator<ApiService>();

  String get message => 'Your Stacked app is ready.';
  String get apiBaseUrl => _apiService.baseUrl;

  Future<void> showConfirmation() async {
    await _dialogService.showCustomDialog(
      variant: DialogType.confirm,
      title: 'Welcome',
      description: 'Your app is wired to Stacked dialogs.',
    );
  }

  Future<void> showNotice() async {
    await _bottomSheetService.showCustomSheet(
      variant: BottomSheetType.notice,
      title: 'Stacked bottom sheet',
      description: 'Use this for contextual content and actions.',
    );
  }
}
