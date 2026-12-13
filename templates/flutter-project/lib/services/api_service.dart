import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  ApiService({http.Client? client, String? baseUrl})
      : _client = client ?? http.Client(),
        baseUrl = baseUrl ??
            const String.fromEnvironment(
              'API_BASE_URL',
              defaultValue: 'https://api.example.com',
            );

  final http.Client _client;
  final String baseUrl;

  Future<Map<String, String>> _headers() async {
    final preferences = await SharedPreferences.getInstance();
    final token = preferences.getString('access_token');
    return {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
  }

  Uri _uri(String path) => Uri.parse(baseUrl).resolve(
        path.startsWith('/') ? path.substring(1) : path,
      );

  Future<http.Response> get(String path) async => _client
      .get(_uri(path), headers: await _headers())
      .timeout(const Duration(seconds: 20));

  Future<http.Response> post(String path, Map<String, Object?> body) async =>
      _client
          .post(_uri(path), headers: await _headers(), body: jsonEncode(body))
          .timeout(const Duration(seconds: 20));

  Future<void> saveAccessToken(String token) async {
    final preferences = await SharedPreferences.getInstance();
    await preferences.setString('access_token', token);
  }

  Future<void> clearAccessToken() async {
    final preferences = await SharedPreferences.getInstance();
    await preferences.remove('access_token');
  }
}
