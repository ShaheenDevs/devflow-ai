import 'package:flutter/material.dart';
import 'package:stacked/stacked.dart';

import '../../common/app_helpers.dart';
import '../../widgets/common/app_primary_button.dart';
import 'startup_viewmodel.dart';
import 'widgets/startup_message.dart';

class StartupView extends StackedView<StartupViewModel> {
  const StartupView({super.key});

  @override
  Widget builder(BuildContext context, StartupViewModel viewModel, Widget? child) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(title: const Text(AppConstants.appName)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(AppConstants.pagePadding),
          children: [
            const SizedBox(height: 28),
            const StartupMessage(),
            const SizedBox(height: 12),
            Text('API origin: ${viewModel.apiBaseUrl}',
                style: const TextStyle(color: AppColors.textSecondary)),
            const SizedBox(height: 28),
            AppPrimaryButton(
              label: 'Open Stacked dialog',
              onPressed: viewModel.showConfirmation,
            ),
            const SizedBox(height: 12),
            AppPrimaryButton(
              label: 'Open Stacked bottom sheet',
              onPressed: viewModel.showNotice,
            ),
          ],
        ),
      ),
    );
  }

  @override
  StartupViewModel viewModelBuilder(BuildContext context) => StartupViewModel();
}
