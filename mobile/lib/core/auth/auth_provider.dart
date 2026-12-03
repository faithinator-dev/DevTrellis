import 'package:flutter/foundation.dart';
import '../api/api_client.dart';

class AuthProvider extends ChangeNotifier {
  AuthProvider(this.api) {
    api.onUnauthorized = sessionExpired;
    restoreSession();
  }
  final ApiClient api;
  bool isLoading = true;
  bool isAuthenticated = false;
  String? email;
  String? errorMessage;

  Future<void> restoreSession() async {
    try {
      final token = await api.readAccessToken();
      isAuthenticated = token != null && token.isNotEmpty;
    } finally {
      isLoading = false;
      notifyListeners();
    }
  }

  Future<void> login(String emailAddress, String password) async {
    isLoading = true;
    errorMessage = null;
    notifyListeners();
    try {
      final result = await api.postMap('/api/v1/auth/login', {
        'email': emailAddress.trim(),
        'password': password,
      });
      final access = result['token']?.toString();
      if (access == null || access.isEmpty) throw const ApiException('The server did not return a sign-in token.');
      await api.saveTokens(access, result['refreshToken']?.toString());
      email = (result['user'] as Map?)?['email']?.toString() ?? emailAddress.trim();
      isAuthenticated = true;
    } catch (error) {
      errorMessage = error.toString();
      rethrow;
    } finally {
      isLoading = false;
      notifyListeners();
    }
  }

  Future<String> register(String emailAddress, String password) async {
    errorMessage = null;
    notifyListeners();
    try {
      final result = await api.postMap('/api/v1/auth/register', {
        'email': emailAddress.trim(),
        'password': password,
      });
      return result['message']?.toString() ?? 'Account created. Check your email to confirm, then sign in.';
    } catch (error) {
      errorMessage = error.toString();
      rethrow;
    }
  }

  Future<void> logout() async {
    await api.clearTokens();
    isAuthenticated = false;
    email = null;
    notifyListeners();
  }

  void sessionExpired() {
    isAuthenticated = false;
    email = null;
    notifyListeners();
  }
}
