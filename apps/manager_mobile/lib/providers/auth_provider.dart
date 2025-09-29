import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../services/auth_service.dart';

// Auth state provider
final authStateProvider = StreamProvider<AuthState>((ref) {
  return AuthService.authStateChanges;
});

// Current user provider
final currentUserProvider = Provider<User?>((ref) {
  final authState = ref.watch(authStateProvider);
  return authState.whenData((state) => state.session?.user).value;
});

// User profile provider
final userProfileProvider = FutureProvider<Map<String, dynamic>?>((ref) async {
  final user = ref.watch(currentUserProvider);
  if (user == null) return null;

  return await AuthService.getUserProfile();
});

// Auth controller provider
final authControllerProvider = Provider<AuthController>((ref) {
  return AuthController(ref);
});

class AuthController {
  AuthController(Ref ref);

  Future<void> signIn({
    required String email,
    required String password,
  }) async {
    await AuthService.signInWithEmail(email: email, password: password);
  }

  Future<void> signOut() async {
    await AuthService.signOut();
  }

  Future<void> resetPassword({required String email}) async {
    await AuthService.resetPassword(email: email);
  }
}