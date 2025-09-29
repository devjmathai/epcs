import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:sqflite/sqflite.dart';
import 'package:path/path.dart';
import '../models/event.dart';
import '../models/manual_attendance.dart';
import '../services/events_service.dart';
import '../services/manual_attendance_service.dart';

class OfflineSyncService {
  static Database? _database;
  static const String _eventsTable = 'cached_events';
  static const String _syncQueueTable = 'sync_queue';

  // Initialize offline database
  static Future<Database> get database async {
    if (_database != null) return _database!;
    _database = await _initDatabase();
    return _database!;
  }

  static Future<Database> _initDatabase() async {
    final databasePath = await getDatabasesPath();
    final path = join(databasePath, 'offline_cache.db');

    return await openDatabase(
      path,
      version: 1,
      onCreate: (db, version) async {
        // Events cache table
        await db.execute('''
          CREATE TABLE $_eventsTable (
            id TEXT PRIMARY KEY,
            data TEXT NOT NULL,
            cached_at TEXT NOT NULL,
            expires_at TEXT NOT NULL
          )
        ''');

        // Sync queue table
        await db.execute('''
          CREATE TABLE $_syncQueueTable (
            id TEXT PRIMARY KEY,
            type TEXT NOT NULL,
            action TEXT NOT NULL,
            data TEXT NOT NULL,
            created_at TEXT NOT NULL,
            retry_count INTEGER DEFAULT 0,
            last_error TEXT
          )
        ''');
      },
    );
  }

  // Cache events data
  static Future<void> cacheEvents(List<Event> events) async {
    final db = await database;
    final now = DateTime.now();
    final expiresAt = now.add(const Duration(hours: 6)); // Cache for 6 hours

    for (final event in events) {
      await db.insert(
        _eventsTable,
        {
          'id': event.id,
          'data': jsonEncode(event.toJson()),
          'cached_at': now.toIso8601String(),
          'expires_at': expiresAt.toIso8601String(),
        },
        conflictAlgorithm: ConflictAlgorithm.replace,
      );
    }
  }

  // Get cached events
  static Future<List<Event>?> getCachedEvents() async {
    final db = await database;
    final now = DateTime.now();

    final List<Map<String, dynamic>> maps = await db.query(
      _eventsTable,
      where: 'expires_at > ?',
      whereArgs: [now.toIso8601String()],
    );

    if (maps.isEmpty) return null;

    try {
      return maps.map((map) {
        final data = jsonDecode(map['data']) as Map<String, dynamic>;
        return Event.fromJson(data);
      }).toList();
    } catch (e) {
      // Clear corrupted cache
      await clearExpiredCache();
      return null;
    }
  }

  // Clear expired cache entries
  static Future<void> clearExpiredCache() async {
    final db = await database;
    final now = DateTime.now();

    await db.delete(
      _eventsTable,
      where: 'expires_at <= ?',
      whereArgs: [now.toIso8601String()],
    );
  }

  // Add action to sync queue
  static Future<void> addToSyncQueue({
    required String type,
    required String action,
    required Map<String, dynamic> data,
  }) async {
    final db = await database;
    final id = '${type}_${action}_${DateTime.now().millisecondsSinceEpoch}';

    await db.insert(_syncQueueTable, {
      'id': id,
      'type': type,
      'action': action,
      'data': jsonEncode(data),
      'created_at': DateTime.now().toIso8601String(),
      'retry_count': 0,
    });
  }

  // Get pending sync items
  static Future<List<SyncQueueItem>> getPendingSyncItems() async {
    final db = await database;
    final List<Map<String, dynamic>> maps = await db.query(
      _syncQueueTable,
      orderBy: 'created_at ASC',
    );

    return maps.map((map) => SyncQueueItem.fromMap(map)).toList();
  }

  // Process sync queue
  static Future<SyncResult> processSyncQueue() async {
    final pendingItems = await getPendingSyncItems();
    if (pendingItems.isEmpty) {
      return SyncResult(success: 0, failed: 0, errors: []);
    }

    int success = 0;
    int failed = 0;
    List<String> errors = [];

    for (final item in pendingItems) {
      try {
        await _processSyncItem(item);
        await _removeSyncItem(item.id);
        success++;
      } catch (e) {
        await _updateSyncItemError(item.id, e.toString());
        failed++;
        errors.add('${item.type}/${item.action}: $e');
      }
    }

    return SyncResult(success: success, failed: failed, errors: errors);
  }

  // Process individual sync item
  static Future<void> _processSyncItem(SyncQueueItem item) async {
    switch (item.type) {
      case 'event':
        await _syncEventItem(item);
        break;
      case 'attendance':
        await _syncAttendanceItem(item);
        break;
      default:
        throw Exception('Unknown sync type: ${item.type}');
    }
  }

  // Sync event-related items
  static Future<void> _syncEventItem(SyncQueueItem item) async {
    switch (item.action) {
      case 'update':
        final eventId = item.data['id'] as String;
        final updates = Map<String, dynamic>.from(item.data);
        updates.remove('id');
        await EventsService.updateEvent(eventId, updates);
        break;
      default:
        throw Exception('Unknown event action: ${item.action}');
    }
  }

  // Sync attendance-related items
  static Future<void> _syncAttendanceItem(SyncQueueItem item) async {
    switch (item.action) {
      case 'submit':
        final attendance = ManualAttendance.fromJson(item.data);
        await ManualAttendanceService.submitAttendance(attendance);
        break;
      default:
        throw Exception('Unknown attendance action: ${item.action}');
    }
  }

  // Remove sync item
  static Future<void> _removeSyncItem(String id) async {
    final db = await database;
    await db.delete(_syncQueueTable, where: 'id = ?', whereArgs: [id]);
  }

  // Update sync item error
  static Future<void> _updateSyncItemError(String id, String error) async {
    final db = await database;
    await db.update(
      _syncQueueTable,
      {
        'retry_count': 'retry_count + 1',
        'last_error': error,
      },
      where: 'id = ?',
      whereArgs: [id],
    );
  }

  // Get connectivity status from SharedPreferences
  static Future<bool> getLastKnownConnectivityStatus() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool('last_connectivity_status') ?? true;
  }

  // Save connectivity status
  static Future<void> saveConnectivityStatus(bool isConnected) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('last_connectivity_status', isConnected);
    await prefs.setString('last_connectivity_check', DateTime.now().toIso8601String());
  }

  // Get cache statistics
  static Future<CacheStats> getCacheStats() async {
    final db = await database;

    final eventsCount = Sqflite.firstIntValue(
      await db.rawQuery('SELECT COUNT(*) FROM $_eventsTable'),
    ) ?? 0;

    final queueCount = Sqflite.firstIntValue(
      await db.rawQuery('SELECT COUNT(*) FROM $_syncQueueTable'),
    ) ?? 0;

    final attendanceCount = await ManualAttendanceService.getUnsyncedAttendance()
        .then((list) => list.length);

    return CacheStats(
      cachedEvents: eventsCount,
      pendingSyncItems: queueCount,
      unsyncedAttendance: attendanceCount,
    );
  }

  // Clear all offline data
  static Future<void> clearAllOfflineData() async {
    final db = await database;
    await db.delete(_eventsTable);
    await db.delete(_syncQueueTable);
    await ManualAttendanceService.clearAllData();

    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('last_connectivity_status');
    await prefs.remove('last_connectivity_check');
  }
}

class SyncQueueItem {
  final String id;
  final String type;
  final String action;
  final Map<String, dynamic> data;
  final DateTime createdAt;
  final int retryCount;
  final String? lastError;

  SyncQueueItem({
    required this.id,
    required this.type,
    required this.action,
    required this.data,
    required this.createdAt,
    this.retryCount = 0,
    this.lastError,
  });

  factory SyncQueueItem.fromMap(Map<String, dynamic> map) {
    return SyncQueueItem(
      id: map['id'] as String,
      type: map['type'] as String,
      action: map['action'] as String,
      data: jsonDecode(map['data']) as Map<String, dynamic>,
      createdAt: DateTime.parse(map['created_at'] as String),
      retryCount: map['retry_count'] as int,
      lastError: map['last_error'] as String?,
    );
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
      return 'Successfully synced $success items';
    } else if (success == 0 && failed > 0) {
      return 'Failed to sync $failed items';
    } else if (success > 0 && failed > 0) {
      return 'Synced $success items, $failed failed';
    } else {
      return 'No items to sync';
    }
  }
}

class CacheStats {
  final int cachedEvents;
  final int pendingSyncItems;
  final int unsyncedAttendance;

  CacheStats({
    required this.cachedEvents,
    required this.pendingSyncItems,
    required this.unsyncedAttendance,
  });

  int get totalPendingItems => pendingSyncItems + unsyncedAttendance;
}