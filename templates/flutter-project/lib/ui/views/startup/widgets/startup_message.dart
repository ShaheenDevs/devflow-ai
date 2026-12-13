import 'package:flutter/material.dart';
import 'package:stacked/stacked.dart';

import '../startup_viewmodel.dart';

class StartupMessage extends ViewModelWidget<StartupViewModel> {
  const StartupMessage({super.key});

  @override
  Widget build(BuildContext context, StartupViewModel viewModel) => Text(
        viewModel.message,
        style: Theme.of(context).textTheme.headlineSmall,
      );
}
