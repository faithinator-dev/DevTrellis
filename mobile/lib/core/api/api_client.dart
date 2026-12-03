import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode});
  final String message;
  final int? statusCode;
  @override
  String toString() => message;
}

class ApiPage {
  const ApiPage({required this.items, required this.total, required this.page, required this.limit});
  final List<Map<String, dynamic>> items;
  final int total, page, limit;
}

class ApiClient {
  ApiClient({http.Client? client, FlutterSecureStorage? storage})
      : _client = client ?? http.Client(),
        _storage = storage ?? const FlutterSecureStorage();

  static const baseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: 'http://10.0.2.2:3000');
  static const supabaseUrl = String.fromEnvironment('SUPABASE_URL');
  static const publishableKey = String.fromEnvironment('SUPABASE_PUBLISHABLE_KEY');
  static const _accessKey = 'devtrellis.accessToken';
  static const _refreshKey = 'devtrellis.refreshToken';
  final http.Client _client;
  final FlutterSecureStorage _storage;
  VoidCallback? onUnauthorized;

  Future<String?> readAccessToken() => _storage.read(key: _accessKey);
  Future<void> saveTokens(String access, String? refresh) async {
    await _storage.write(key: _accessKey, value: access);
    if (refresh != null && refresh.isNotEmpty) {
      await _storage.write(key: _refreshKey, value: refresh);
    }
  }
  Future<void> clearTokens() async {
    await _storage.delete(key: _accessKey);
    await _storage.delete(key: _refreshKey);
  }

  Future<Map<String, dynamic>> getMap(String path) => _requestMap('GET', path);
  Future<Map<String, dynamic>> postMap(String path, Map<String, dynamic> body) => _requestMap('POST', path, body: body);
  Future<Map<String, dynamic>> patchMap(String path, Map<String, dynamic> body) => _requestMap('PATCH', path, body: body);
  Future<void> delete(String path) async { await _request('DELETE', path); }

  Future<ApiPage> getPage(String path) async {
    final payload = await _request('GET', path);
    final rows = payload['data'];
    final meta = Map<String, dynamic>.from(payload['meta'] as Map? ?? const {});
    return ApiPage(
      items: rows is List ? rows.map((row) => Map<String, dynamic>.from(row as Map)).toList() : const [],
      total: (meta['total'] as num?)?.toInt() ?? 0,
      page: (meta['page'] as num?)?.toInt() ?? 1,
      limit: (meta['limit'] as num?)?.toInt() ?? 20,
    );
  }

  Future<Map<String, dynamic>> _requestMap(String method, String path, {Map<String, dynamic>? body}) async {
    final payload = await _request(method, path, body: body);
    final data = payload['data'];
    return Map<String, dynamic>.from(data is Map ? data : payload);
  }

  Future<Map<String, dynamic>> _request(String method, String path, {Map<String, dynamic>? body, bool retryAuth = true}) async {
    final uri = Uri.parse('$baseUrl$path');
    final token = await readAccessToken();
    final headers = <String, String>{
      'Accept': 'application/json',
      if (body != null) 'Content-Type': 'application/json',
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
    late http.Response response;
    try {
      final request = http.Request(method, uri)..headers.addAll(headers);
      if (body != null) request.body = jsonEncode(body);
      final streamed = await _client.send(request).timeout(const Duration(seconds: 20));
      response = await http.Response.fromStream(streamed);
    } on Exception {
      throw const ApiException('Could not reach DevTrellis. Check your connection and API URL.');
    }
    final decoded = response.body.isEmpty ? <String, dynamic>{} : _decode(response.body);
    if (response.statusCode == 401) {
      if (retryAuth && await _refreshSession()) {
        return _request(method, path, body: body, retryAuth: false);
      }
      await clearTokens();
      onUnauthorized?.call();
      throw const ApiException('Your session expired. Please sign in again.', statusCode: 401);
    }
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final error = decoded['error'];
      final message = error is Map ? error['message']?.toString() : null;
      throw ApiException(message ?? 'Request failed (' + response.statusCode.toString() + ').', statusCode: response.statusCode);
    }
    return decoded;
  }

  Future<bool> _refreshSession() async {
    final refreshToken = await _storage.read(key: _refreshKey);
    if (refreshToken == null || refreshToken.isEmpty || supabaseUrl.isEmpty || publishableKey.isEmpty) {
      return false;
    }
    try {
      final response = await _client.post(
        Uri.parse(supabaseUrl + '/auth/v1/token?grant_type=refresh_token'),
        headers: {'Content-Type': 'application/json', 'apikey': publishableKey},
        body: jsonEncode({'refresh_token': refreshToken}),
      ).timeout(const Duration(seconds: 15));
      if (response.statusCode < 200 || response.statusCode >= 300) return false;
      final payload = _decode(response.body);
      final access = payload['access_token']?.toString();
      final rotatedRefresh = payload['refresh_token']?.toString();
      if (access == null || access.isEmpty) return false;
      await saveTokens(access, rotatedRefresh);
      return true;
    } on Exception {
      return false;
    }
  }

  Map<String, dynamic> _decode(String source) {
    try {
      final value = jsonDecode(source);
      return value is Map<String, dynamic> ? value : <String, dynamic>{};
    } on FormatException {
      throw const ApiException('The server returned an invalid response.');
    }
  }
  void close() => _client.close();
}
