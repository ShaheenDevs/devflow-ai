import 'package:flutter/material.dart';
import 'package:stacked/stacked.dart';
import 'package:stacked_services/stacked_services.dart';

class ConfirmDialog extends StackedView<ConfirmDialogModel> {
  const ConfirmDialog({required this.request, required this.completer, super.key});

  final DialogRequest request;
  final Function(DialogResponse) completer;

  @override
  Widget builder(BuildContext context, ConfirmDialogModel viewModel, Widget? child) {
    return AlertDialog(
      title: Text(request.title ?? 'Confirm'),
      content: Text(request.description ?? 'Continue with this action?'),
      actions: [
        TextButton(
          onPressed: () => completer(DialogResponse(confirmed: false)),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () => completer(DialogResponse(confirmed: true)),
          child: const Text('Continue'),
        ),
      ],
    );
  }

  @override
  ConfirmDialogModel viewModelBuilder(BuildContext context) => ConfirmDialogModel();
}

class ConfirmDialogModel extends BaseViewModel {}
