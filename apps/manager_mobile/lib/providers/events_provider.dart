import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/event.dart';
import '../services/events_service.dart';

// Events filter state
enum EventFilter { upcoming, today, completed }

final eventFilterProvider = StateProvider<EventFilter>((ref) => EventFilter.today);

// Events list provider
final eventsProvider = FutureProvider<List<Event>>((ref) async {
  return await EventsService.getAssignedEvents();
});

// Filtered events provider
final filteredEventsProvider = Provider<AsyncValue<List<Event>>>((ref) {
  final eventsAsync = ref.watch(eventsProvider);
  final filter = ref.watch(eventFilterProvider);

  return eventsAsync.when(
    data: (events) {
      final now = DateTime.now();
      final today = DateTime(now.year, now.month, now.day);

      List<Event> filtered;
      switch (filter) {
        case EventFilter.upcoming:
          filtered = events.where((event) {
            final eventDate = DateTime(event.startAt.year, event.startAt.month, event.startAt.day);
            return eventDate.isAfter(today) && !event.isCompleted;
          }).toList();
          break;
        case EventFilter.today:
          filtered = events.where((event) {
            final eventDate = DateTime(event.startAt.year, event.startAt.month, event.startAt.day);
            return eventDate.isAtSameMomentAs(today) || event.status == EventStatus.ongoing;
          }).toList();
          break;
        case EventFilter.completed:
          filtered = events.where((event) {
            final eventDate = DateTime(event.startAt.year, event.startAt.month, event.startAt.day);
            return eventDate.isBefore(today) || event.isCompleted;
          }).toList();
          break;
      }
      return AsyncValue.data(filtered);
    },
    loading: () => const AsyncValue.loading(),
    error: (error, stack) => AsyncValue.error(error, stack),
  );
});

// Single event provider
final eventProvider = FutureProvider.family<Event, String>((ref, eventId) async {
  return await EventsService.getEvent(eventId);
});

// Events controller
final eventsControllerProvider = Provider<EventsController>((ref) {
  return EventsController(ref);
});

class EventsController {
  final Ref _ref;

  EventsController(this._ref);

  void setFilter(EventFilter filter) {
    _ref.read(eventFilterProvider.notifier).state = filter;
  }

  Future<void> refreshEvents() async {
    _ref.invalidate(eventsProvider);
  }

  Future<Event> updateEvent(String eventId, Map<String, dynamic> updates) async {
    final updatedEvent = await EventsService.updateEvent(eventId, updates);
    // Refresh the events list to reflect changes
    _ref.invalidate(eventsProvider);
    _ref.invalidate(eventProvider(eventId));
    return updatedEvent;
  }
}