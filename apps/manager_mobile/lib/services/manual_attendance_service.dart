import 'package:sqflite/sqflite.dart';
import 'package:path/path.dart';
import '../models/manual_attendance.dart';
import '../config/supabase_config.dart';

class ManualAttendanceService {
  static Database? _database;
  static const String _tableName = 'manual_attendance';

  // Initialize local database
  static Future<Database> get database async {
    if (_database != null) return _database!;
    _database = await _initDatabase();
    return _database!;
  }

  static Future<Database> _initDatabase() async {
    final databasePath = await getDatabasesPath();
    final path = join(databasePath, 'attendance.db');

    return await openDatabase(
      path,
      version: 1,
      onCreate: (db, version) {
        return db.execute('''
          CREATE TABLE $_tableName (
            id TEXT PRIMARY KEY,
            event_id TEXT NOT NULL,
            location_section TEXT,
            count INTEGER NOT NULL,
            notes TEXT,
            timestamp TEXT NOT NULL,
            latitude REAL,
            longitude REAL,
            status TEXT NOT NULL,
            synced INTEGER DEFAULT 0
          )
        ''');
      },
    );
  }

  // Save attendance entry locally
  static Future<void> saveAttendanceLocally(ManualAttendance attendance) async {
    final db = await database;
    final data = attendance.toJson();
    data['synced'] = 0; // Mark as not synced

    await db.insert(
      _tableName,
      data,
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  // Get all attendance entries for an event
  static Future<List<ManualAttendance>> getAttendanceForEvent(String eventId) async {
    final db = await database;
    final List<Map<String, dynamic>> maps = await db.query(
      _tableName,
      where: 'event_id = ?',
      whereArgs: [eventId],
      orderBy: 'timestamp DESC',
    );

    return maps.map((map) => ManualAttendance.fromJson(map)).toList();
  }

  // Get all unsynced attendance entries
  static Future<List<ManualAttendance>> getUnsyncedAttendance() async {
    final db = await database;
    final List<Map<String, dynamic>> maps = await db.query(
      _tableName,
      where: 'synced = ?',
      whereArgs: [0],
      orderBy: 'timestamp ASC',
    );

    return maps.map((map) => ManualAttendance.fromJson(map)).toList();
  }

  // Update attendance entry
  static Future<void> updateAttendance(ManualAttendance attendance) async {
    final db = await database;
    final data = attendance.toJson();
    data['synced'] = 0; // Mark as not synced

    await db.update(
      _tableName,
      data,
      where: 'id = ?',
      whereArgs: [attendance.id],
    );
  }

  // Delete attendance entry
  static Future<void> deleteAttendance(String id) async {
    final db = await database;
    await db.delete(
      _tableName,
      where: 'id = ?',
      whereArgs: [id],
    );
  }

  // Mark attendance as synced
  static Future<void> markAsSynced(String id) async {
    final db = await database;
    await db.update(
      _tableName,
      {'synced': 1},
      where: 'id = ?',
      whereArgs: [id],
    );
  }

  // Submit attendance to server
  static Future<void> submitAttendance(ManualAttendance attendance) async {
    try {
      final token = SupabaseConfig.client.auth.currentSession?.accessToken;
      if (token == null) throw Exception('Not authenticated');

      // Submit to Supabase table
      await SupabaseConfig.client
          .from('manual_attendance')
          .insert(attendance.toJson());

      // Mark as synced locally
      await markAsSynced(attendance.id);
    } catch (e) {
      throw Exception('Failed to submit attendance: $e');
    }
  }

  // Sync all unsynced attendance entries
  static Future<SyncResult> syncPendingAttendance() async {
    final unsynced = await getUnsyncedAttendance();
    if (unsynced.isEmpty) {
      return SyncResult(success: 0, failed: 0, errors: []);
    }

    int success = 0;
    int failed = 0;
    List<String> errors = [];

    for (final attendance in unsynced) {
      try {
        await submitAttendance(attendance);
        success++;
      } catch (e) {
        failed++;
        errors.add('Failed to sync ${attendance.id}: $e');
      }
    }

    return SyncResult(success: success, failed: failed, errors: errors);
  }

  // Get attendance summary for an event
  static Future<AttendanceSummary> getAttendanceSummary(String eventId) async {
    final entries = await getAttendanceForEvent(eventId);
    return AttendanceSummary.fromEntries(entries);
  }

  // Clear all data (for testing/reset)
  static Future<void> clearAllData() async {
    final db = await database;
    await db.delete(_tableName);
  }
}

class SyncResult {
  final int success;
  final int failed;
  final List<String> errors;

  SyncResult({
    required this.success,
    required this.failed,
    required this.errors,
  });

  bool get hasErrors => failed > 0;
  bool get hasSuccess => success > 0;

  String get message {
    if (success > 0 && failed == 0) {
      return 'Successfully synced $success entries';
    } else if (success == 0 && failed > 0) {
      return 'Failed to sync $failed entries';
    } else if (success > 0 && failed > 0) {
      return 'Synced $success entries, $failed failed';
    } else {
      return 'No entries to sync';
    }
  }
}