import 'package:dio/dio.dart';
import '../config/supabase_config.dart';
import '../models/event.dart';

class EventsService {
  static final Dio _dio = Dio();

  static Future<List<Event>> getAssignedEvents({
    int page = 1,
    int pageSize = 100,
    String sort = 'startAt:desc',
  }) async {
    try {
      final token = SupabaseConfig.client.auth.currentSession?.accessToken;
      if (token == null) throw Exception('Not authenticated');

      final response = await _dio.get(
        '${SupabaseConfig.url}/functions/v1/events',
        queryParameters: {
          'page': page,
          'pageSize': pageSize,
          'sort': sort,
        },
        options: Options(
          headers: {
            'Authorization': 'Bearer $token',
            'Content-Type': 'application/json',
          },
        ),
      );

      if (response.statusCode == 200) {
        final data = response.data as Map<String, dynamic>;
        final eventsData = data['data'] as List<dynamic>;
        return eventsData.map((json) => Event.fromJson(json)).toList();
      } else {
        throw Exception('Failed to load events: ${response.statusCode}');
      }
    } on DioException catch (e) {
      throw Exception('Network error: ${e.message}');
    } catch (e) {
      throw Exception('Failed to load events: $e');
    }
  }

  static Future<Event> getEvent(String eventId) async {
    try {
      final token = SupabaseConfig.client.auth.currentSession?.accessToken;
      if (token == null) throw Exception('Not authenticated');

      final response = await _dio.get(
        '${SupabaseConfig.url}/functions/v1/events/$eventId',
        options: Options(
          headers: {
            'Authorization': 'Bearer $token',
            'Content-Type': 'application/json',
          },
        ),
      );

      if (response.statusCode == 200) {
        return Event.fromJson(response.data);
      } else {
        throw Exception('Failed to load event: ${response.statusCode}');
      }
    } on DioException catch (e) {
      throw Exception('Network error: ${e.message}');
    } catch (e) {
      throw Exception('Failed to load event: $e');
    }
  }

  static Future<Event> updateEvent(String eventId, Map<String, dynamic> updates) async {
    try {
      final token = SupabaseConfig.client.auth.currentSession?.accessToken;
      if (token == null) throw Exception('Not authenticated');

      final response = await _dio.put(
        '${SupabaseConfig.url}/functions/v1/events/$eventId',
        data: updates,
        options: Options(
          headers: {
            'Authorization': 'Bearer $token',
            'Content-Type': 'application/json',
          },
        ),
      );

      if (response.statusCode == 200) {
        return Event.fromJson(response.data);
      } else {
        throw Exception('Failed to update event: ${response.statusCode}');
      }
    } on DioException catch (e) {
      throw Exception('Network error: ${e.message}');
    } catch (e) {
      throw Exception('Failed to update event: $e');
    }
  }
}