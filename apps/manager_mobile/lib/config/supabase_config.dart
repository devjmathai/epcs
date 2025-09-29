import 'package:supabase_flutter/supabase_flutter.dart';

class SupabaseConfig {
  static const String url = 'https://kcnxelutlooxcxebpsqo.supabase.co';
  static const String anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtjbnhlbHV0bG9veGN4ZWJwc3FvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg4ODU4NTAsImV4cCI6MjA3NDQ2MTg1MH0.pHssrFyS0eRnuMQ0eZNH4VGFlk3o2ktjG9D6Qt190NQ';

  static SupabaseClient get client => Supabase.instance.client;

  static Future<void> initialize() async {
    await Supabase.initialize(
      url: url,
      anonKey: anonKey,
    );
  }
}