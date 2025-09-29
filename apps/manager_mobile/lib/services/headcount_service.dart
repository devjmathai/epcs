import 'dart:convert';
import 'dart:typed_data';
import '../config/supabase_config.dart';

class HeadcountService {
  // Submit image for AI headcount analysis
  static Future<HeadcountResult> submitForHeadcount({
    required Uint8List imageBytes,
    required String eventId,
    double? latitude,
    double? longitude,
  }) async {
    try {
      final token = SupabaseConfig.client.auth.currentSession?.accessToken;
      if (token == null) throw Exception('Not authenticated');

      // Convert image bytes to base64
      final base64Image = base64Encode(imageBytes);

      // Prepare request body
      final requestBody = {
        'imageBase64': base64Image,
        'mimeType': 'image/jpeg',
        'eventId': eventId,
        if (latitude != null) 'latitude': latitude,
        if (longitude != null) 'longitude': longitude,
        'timestamp': DateTime.now().toIso8601String(),
      };

      // Call Supabase Edge Function
      final response = await SupabaseConfig.client.functions.invoke(
        'ai-headcount',
        body: requestBody,
      );

      if (response.data == null) {
        throw Exception('No response from AI headcount service');
      }

      final data = response.data as Map<String, dynamic>;
      return HeadcountResult.fromJson(data);
    } catch (e) {
      throw Exception('Failed to submit for headcount: $e');
    }
  }

  // Get headcount history for an event
  static Future<List<HeadcountResult>> getHeadcountHistory(String eventId) async {
    try {
      final response = await SupabaseConfig.client
          .from('ai_headcount_submissions')
          .select('*')
          .eq('event_id', eventId)
          .order('created_at', ascending: false);

      final data = response as List<dynamic>;
      return data.map((json) => HeadcountResult.fromJson(json)).toList();
    } catch (e) {
      throw Exception('Failed to get headcount history: $e');
    }
  }
}

class HeadcountResult {
  final String? id;
  final int count;
  final double confidence;
  final String? eventId;
  final double? latitude;
  final double? longitude;
  final DateTime? timestamp;
  final String? status;
  final String? error;

  HeadcountResult({
    this.id,
    required this.count,
    required this.confidence,
    this.eventId,
    this.latitude,
    this.longitude,
    this.timestamp,
    this.status,
    this.error,
  });

  factory HeadcountResult.fromJson(Map<String, dynamic> json) {
    return HeadcountResult(
      id: json['id'] as String?,
      count: (json['count'] ?? 0) as int,
      confidence: ((json['confidence'] ?? 0.0) as num).toDouble(),
      eventId: json['event_id'] as String?,
      latitude: json['latitude'] as double?,
      longitude: json['longitude'] as double?,
      timestamp: json['timestamp'] != null
          ? DateTime.parse(json['timestamp'] as String)
          : json['created_at'] != null
              ? DateTime.parse(json['created_at'] as String)
              : null,
      status: json['status'] as String?,
      error: json['error'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'count': count,
      'confidence': confidence,
      'event_id': eventId,
      'latitude': latitude,
      'longitude': longitude,
      'timestamp': timestamp?.toIso8601String(),
      'status': status,
      'error': error,
    };
  }

  bool get isSuccessful => error == null && status != 'error';

  String get confidencePercentage => '${(confidence * 100).toStringAsFixed(0)}%';
}