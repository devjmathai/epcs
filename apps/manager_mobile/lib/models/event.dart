import 'package:intl/intl.dart';

enum EventStatus {
  draft,
  pending,
  approved,
  published,
  ongoing,
  completed,
  archived,
}

class Event {
  final String id;
  final String title;
  final String? ministryId;
  final String? ministry;
  final String? description;
  final String? venue;
  final DateTime startAt;
  final DateTime endAt;
  final EventStatus status;
  final int expectedParticipants;
  final String? locationId;
  final String? bannerPath;
  final DateTime createdAt;
  final int? aiCount;
  final double? confidence;

  Event({
    required this.id,
    required this.title,
    this.ministryId,
    this.ministry,
    this.description,
    this.venue,
    required this.startAt,
    required this.endAt,
    required this.status,
    required this.expectedParticipants,
    this.locationId,
    this.bannerPath,
    required this.createdAt,
    this.aiCount,
    this.confidence,
  });

  factory Event.fromJson(Map<String, dynamic> json) {
    return Event(
      id: json['id'] as String,
      title: json['title'] as String,
      ministryId: json['ministryId'] as String?,
      ministry: json['ministry'] as String?,
      description: json['description'] as String?,
      venue: json['venue'] as String?,
      startAt: DateTime.parse(json['startAt'] as String),
      endAt: DateTime.parse(json['endAt'] as String),
      status: _parseStatus(json['status'] as String),
      expectedParticipants: json['expectedParticipants'] as int,
      locationId: json['locationId'] as String?,
      bannerPath: json['banner_path'] as String?,
      createdAt: DateTime.parse(json['createdAt'] as String),
      aiCount: json['aiCount'] as int?,
      confidence: json['confidence'] as double?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'ministryId': ministryId,
      'ministry': ministry,
      'description': description,
      'venue': venue,
      'startAt': startAt.toIso8601String(),
      'endAt': endAt.toIso8601String(),
      'status': status.name,
      'expectedParticipants': expectedParticipants,
      'locationId': locationId,
      'banner_path': bannerPath,
      'createdAt': createdAt.toIso8601String(),
      'aiCount': aiCount,
      'confidence': confidence,
    };
  }

  static EventStatus _parseStatus(String status) {
    switch (status.toLowerCase()) {
      case 'draft':
        return EventStatus.draft;
      case 'pending':
        return EventStatus.pending;
      case 'approved':
        return EventStatus.approved;
      case 'published':
        return EventStatus.published;
      case 'ongoing':
        return EventStatus.ongoing;
      case 'completed':
        return EventStatus.completed;
      case 'archived':
        return EventStatus.archived;
      default:
        return EventStatus.draft;
    }
  }

  String get formattedDate {
    return DateFormat('MMM dd, yyyy').format(startAt);
  }

  String get formattedTime {
    return DateFormat('HH:mm').format(startAt);
  }

  bool get isToday {
    final today = DateTime.now();
    return startAt.year == today.year &&
        startAt.month == today.month &&
        startAt.day == today.day;
  }

  bool get isUpcoming {
    return startAt.isAfter(DateTime.now()) && status != EventStatus.completed;
  }

  bool get isCompleted {
    return status == EventStatus.completed || endAt.isBefore(DateTime.now());
  }
}