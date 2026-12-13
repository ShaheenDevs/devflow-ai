import 'package:flutter_test/flutter_test.dart';
import 'package:devflow_stacked_starter/ui/common/app_helpers.dart';

void main() {
  group('AppValidators', () {
    test('required rejects blank values', () {
      expect(AppValidators.required('  '), 'This field is required.');
      expect(AppValidators.required('value'), isNull);
    });

    test('email validates common email input', () {
      expect(AppValidators.email('person@example.com'), isNull);
      expect(AppValidators.email('not-an-email'), 'Enter a valid email.');
    });
  });

  test('AppFormatters formats a local date', () {
    expect(AppFormatters.date(DateTime(2026, 12, 14)), '14/12/2026');
  });
}
