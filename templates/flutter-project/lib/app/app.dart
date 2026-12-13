import 'package:stacked/stacked_annotations.dart';
import 'package:stacked_services/stacked_services.dart';

import '../services/api_service.dart';
import '../ui/bottom_sheets/notice/notice_sheet.dart';
import '../ui/dialogs/confirm/confirm_dialog.dart';
import '../ui/views/startup/startup_view.dart';

@StackedApp(
  routes: [MaterialRoute(page: StartupView, initial: true)],
  dependencies: [
    LazySingleton(classType: NavigationService),
    LazySingleton(classType: DialogService),
    LazySingleton(classType: BottomSheetService),
    LazySingleton(classType: ApiService),
  ],
  dialogs: [StackedDialog(classType: ConfirmDialog)],
  bottomsheets: [StackedBottomsheet(classType: NoticeSheet)],
)
class App {}
