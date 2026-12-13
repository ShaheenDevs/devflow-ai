import 'package:flutter/material.dart';
import 'package:stacked/stacked.dart';
import 'package:stacked_services/stacked_services.dart';

class NoticeSheet extends StackedView<NoticeSheetModel> {
  const NoticeSheet({required this.request, required this.completer, super.key});

  final SheetRequest request;
  final Function(SheetResponse) completer;

  @override
  Widget builder(BuildContext context, NoticeSheetModel viewModel, Widget? child) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(request.title ?? 'Notice',
                style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 8),
            Text(request.description ?? 'Add contextual content here.'),
            const SizedBox(height: 20),
            Align(
              alignment: Alignment.centerRight,
              child: FilledButton(
                onPressed: () => completer(SheetResponse(confirmed: true)),
                child: const Text('Done'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  NoticeSheetModel viewModelBuilder(BuildContext context) => NoticeSheetModel();
}

class NoticeSheetModel extends BaseViewModel {}
