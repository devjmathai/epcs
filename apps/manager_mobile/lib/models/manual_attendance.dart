import 'package:uuid/uuid.dart';

class ManualAttendance {
  final String id;
  final String eventId;
  final String? locationSection;
  final int count;
  final String? notes;
  final DateTime timestamp;
  final double? latitude;
  final double? longitude;
  final AttendanceStatus status;

  ManualAttendance({
    String? id,
    required this.eventId,
    this.locationSection,
    required this.count,
    this.notes,
    DateTime? timestamp,
    this.latitude,
    this.longitude,
    this.status = AttendanceStatus.draft,
  }) : id = id ?? const Uuid().v4(),
       timestamp = timestamp ?? DateTime.now();

  factory ManualAttendance.fromJson(Map<String, dynamic> json) {
    return ManualAttendance(
      id: json['id'] as String,
      eventId: json['event_id'] as String,
      locationSection: json['location_section'] as String?,
      count: json['count'] as int,
      notes: json['notes'] as String?,
      timestamp: DateTime.parse(json['timestamp'] as String),
      latitude: json['latitude'] as double?,
      longitude: json['longitude'] as double?,
      status: _parseStatus(json['status'] as String?),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'event_id': eventId,
      'location_section': locationSection,
      'count': count,
      'notes': notes,
      'timestamp': timestamp.toIso8601String(),
      'latitude': latitude,
      'longitude': longitude,
      'status': status.name,
    };
  }

  static AttendanceStatus _parseStatus(String? status) {
    switch (status?.toLowerCase()) {
      case 'draft':
        return AttendanceStatus.draft;
      case 'submitted':
        return AttendanceStatus.submitted;
      case 'confirmed':
        return AttendanceStatus.confirmed;
      default:
        return AttendanceStatus.draft;
    }
  }

  ManualAttendance copyWith({
    String? id,
    String? eventId,
    String? locationSection,
    int? count,
    String? notes,
    DateTime? timestamp,
    double? latitude,
    double? longitude,
    AttendanceStatus? status,
  }) {
    return ManualAttendance(
      id: id ?? this.id,
      eventId: eventId ?? this.eventId,
      locationSection: locationSection ?? this.locationSection,
      count: count ?? this.count,
      notes: notes ?? this.notes,
      timestamp: timestamp ?? this.timestamp,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      status: status ?? this.status,
    );
  }

  String get formattedDateTime {
    return '${timestamp.day}/${timestamp.month}/${timestamp.year} ${timestamp.hour.toString().padLeft(2, '0')}:${timestamp.minute.toString().padLeft(2, '0')}';
  }
}

enum AttendanceStatus {
  draft,
  submitted,
  confirmed,
}

class AttendanceSummary {
  final int totalCount;
  final int draftCount;
  final int submittedCount;
  final int confirmedCount;
  final List<ManualAttendance> entries;

  AttendanceSummary({
    required this.totalCount,
    required this.draftCount,
    required this.submittedCount,
    required this.confirmedCount,
    required this.entries,
  });

  factory AttendanceSummary.fromEntries(List<ManualAttendance> entries) {
    int draft = 0, submitted = 0, confirmed = 0;

    for (final entry in entries) {
      switch (entry.status) {
        case AttendanceStatus.draft:
          draft++;
          break;
        case AttendanceStatus.submitted:
          submitted++;
          break;
        case AttendanceStatus.confirmed:
          confirmed++;
          break;
      }
    }

    return AttendanceSummary(
      totalCount: entries.fold(0, (sum, entry) => sum + entry.count),
      draftCount: draft,
      submittedCount: submitted,
      confirmedCount: confirmed,
      entries: entries,
    );
  }
}