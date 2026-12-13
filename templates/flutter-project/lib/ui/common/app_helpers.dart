import 'package:flutter/material.dart';

abstract final class AppColors {
  static const primary = Color(0xFF3157D5);
  static const background = Color(0xFFF6F7FB);
  static const textPrimary = Color(0xFF172033);
  static const textSecondary = Color(0xFF68738A);
}

abstract final class AppConstants {
  static const appName = 'DevFlow Starter';
  static const requestTimeout = Duration(seconds: 20);
  static const pagePadding = 20.0;
}

abstract final class AppValidators {
  static String? required(String? value, {String label = 'This field'}) =>
      value == null || value.trim().isEmpty ? '$label is required.' : null;

  static String? email(String? value) {
    final error = required(value, label: 'Email');
    if (error != null) return error;
    return RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(value!.trim())
        ? null
        : 'Enter a valid email.';
  }
}

abstract final class AppFormatters {
  static String date(DateTime value) {
    final local = value.toLocal();
    final day = local.day.toString().padLeft(2, '0');
    final month = local.month.toString().padLeft(2, '0');
    return '$day/$month/${local.year}';
  }
}
