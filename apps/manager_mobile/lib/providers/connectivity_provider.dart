import 'dart:async';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../services/offline_sync_service.dart';

// Connectivity status provider
final connectivityProvider = StateNotifierProvider<ConnectivityNotifier, ConnectivityState>((ref) {
  return ConnectivityNotifier();
});

// Auto sync provider
final autoSyncProvider = FutureProvider<void>((ref) async {
  final connectivity = ref.watch(connectivityProvider);
  if (connectivity.isConnected) {
    // Trigger auto sync when connected
    await OfflineSyncService.processSyncQueue();
  }
});

class ConnectivityNotifier extends StateNotifier<ConnectivityState> {
  Timer? _timer;
  static const Duration _checkInterval = Duration(seconds: 30);

  ConnectivityNotifier() : super(const ConnectivityState()) {
    _initializeConnectivity();
    _startPeriodicCheck();
  }

  Future<void> _initializeConnectivity() async {
    // Load last known status
    final lastKnownStatus = await OfflineSyncService.getLastKnownConnectivityStatus();

    // Check current connectivity
    final isConnected = await _checkConnectivity();

    state = state.copyWith(
      isConnected: isConnected,
      lastChecked: DateTime.now(),
      wasOffline: !lastKnownStatus && isConnected, // Was offline, now online
    );

    await OfflineSyncService.saveConnectivityStatus(isConnected);
  }

  void _startPeriodicCheck() {
    _timer = Timer.periodic(_checkInterval, (_) async {
      await checkConnectivity();
    });
  }

  Future<void> checkConnectivity() async {
    final previousStatus = state.isConnected;
    final isConnected = await _checkConnectivity();

    state = state.copyWith(
      isConnected: isConnected,
      lastChecked: DateTime.now(),
      wasOffline: !previousStatus && isConnected, // Just came back online
    );

    await OfflineSyncService.saveConnectivityStatus(isConnected);

    // Auto sync when connectivity is restored
    if (!previousStatus && isConnected) {
      await _autoSync();
    }
  }

  Future<bool> _checkConnectivity() async {
    try {
      // Try to lookup Google's DNS
      final result = await InternetAddress.lookup('google.com');
      return result.isNotEmpty && result[0].rawAddress.isNotEmpty;
    } catch (e) {
      return false;
    }
  }

  Future<void> _autoSync() async {
    try {
      state = state.copyWith(isSyncing: true);

      // Process sync queue
      final result = await OfflineSyncService.processSyncQueue();

      state = state.copyWith(
        isSyncing: false,
        lastSyncResult: result,
        lastSyncAt: DateTime.now(),
      );
    } catch (e) {
      state = state.copyWith(
        isSyncing: false,
        lastSyncError: e.toString(),
      );
    }
  }

  Future<void> forceSyncNow() async {
    if (!state.isConnected) {
      throw Exception('No internet connection available');
    }
    await _autoSync();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }
}

class ConnectivityState {
  final bool isConnected;
  final DateTime? lastChecked;
  final bool wasOffline;
  final bool isSyncing;
  final SyncResult? lastSyncResult;
  final DateTime? lastSyncAt;
  final String? lastSyncError;

  const ConnectivityState({
    this.isConnected = true,
    this.lastChecked,
    this.wasOffline = false,
    this.isSyncing = false,
    this.lastSyncResult,
    this.lastSyncAt,
    this.lastSyncError,
  });

  ConnectivityState copyWith({
    bool? isConnected,
    DateTime? lastChecked,
    bool? wasOffline,
    bool? isSyncing,
    SyncResult? lastSyncResult,
    DateTime? lastSyncAt,
    String? lastSyncError,
  }) {
    return ConnectivityState(
      isConnected: isConnected ?? this.isConnected,
      lastChecked: lastChecked ?? this.lastChecked,
      wasOffline: wasOffline ?? false, // Reset after acknowledgment
      isSyncing: isSyncing ?? this.isSyncing,
      lastSyncResult: lastSyncResult ?? this.lastSyncResult,
      lastSyncAt: lastSyncAt ?? this.lastSyncAt,
      lastSyncError: lastSyncError,
    );
  }

  String get statusText {
    if (isSyncing) return 'Syncing...';
    if (!isConnected) return 'Offline';
    return 'Online';
  }

  Color get statusColor {
    if (isSyncing) return const Color(0xFFFF9800); // Orange
    if (!isConnected) return const Color(0xFFF44336); // Red
    return const Color(0xFF4CAF50); // Green
  }
}

// Cache stats provider
final cacheStatsProvider = FutureProvider<CacheStats>((ref) async {
  return await OfflineSyncService.getCacheStats();
});

// Sync controller provider
final syncControllerProvider = Provider<SyncController>((ref) {
  return SyncController(ref);
});

class SyncController {
  final Ref _ref;

  SyncController(this._ref);

  Future<void> forceSyncNow() async {
    final connectivityNotifier = _ref.read(connectivityProvider.notifier);
    await connectivityNotifier.forceSyncNow();
    _ref.invalidate(cacheStatsProvider);
  }

  Future<void> clearOfflineData() async {
    await OfflineSyncService.clearAllOfflineData();
    _ref.invalidate(cacheStatsProvider);
  }
}