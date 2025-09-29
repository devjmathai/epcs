import 'package:flutter/material.dart';
import '../models/event.dart';
import '../providers/events_provider.dart';
import '../screens/headcount/camera_screen.dart';
import '../screens/events/event_details_screen.dart';

class EventCard extends StatelessWidget {
  final Event event;
  final EventFilter filter;

  const EventCard({
    super.key,
    required this.event,
    required this.filter,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Event banner
            if (event.bannerPath != null)
              Container(
                height: 120,
                width: double.infinity,
                margin: const EdgeInsets.only(bottom: 12),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(8),
                  image: DecorationImage(
                    image: NetworkImage(event.bannerPath!),
                    fit: BoxFit.cover,
                  ),
                ),
              )
            else
              Container(
                height: 120,
                width: double.infinity,
                margin: const EdgeInsets.only(bottom: 12),
                decoration: BoxDecoration(
                  color: Colors.grey[200],
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Center(
                  child: Text(
                    'No banner',
                    style: TextStyle(
                      color: Colors.grey,
                      fontSize: 12,
                    ),
                  ),
                ),
              ),

            // Event title
            Text(
              event.title,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 4),

            // Ministry
            if (event.ministry != null)
              Text(
                event.ministry!,
                style: TextStyle(
                  fontSize: 14,
                  color: Colors.grey[600],
                ),
              ),
            const SizedBox(height: 8),

            // Date and time
            Row(
              children: [
                const Icon(Icons.calendar_today, size: 16, color: Colors.grey),
                const SizedBox(width: 4),
                Text(
                  event.formattedDate,
                  style: const TextStyle(fontSize: 14, color: Colors.grey),
                ),
                const SizedBox(width: 16),
                const Icon(Icons.access_time, size: 16, color: Colors.grey),
                const SizedBox(width: 4),
                Text(
                  event.formattedTime,
                  style: const TextStyle(fontSize: 14, color: Colors.grey),
                ),
              ],
            ),
            const SizedBox(height: 8),

            // Location
            if (event.venue != null)
              Row(
                children: [
                  const Icon(Icons.location_on, size: 16, color: Colors.grey),
                  const SizedBox(width: 4),
                  Expanded(
                    child: Text(
                      event.venue!,
                      style: const TextStyle(fontSize: 14, color: Colors.grey),
                    ),
                  ),
                ],
              ),
            const SizedBox(height: 12),

            // Expected participants
            Row(
              children: [
                const Icon(Icons.people, size: 16, color: Colors.grey),
                const SizedBox(width: 4),
                Text(
                  '${event.expectedParticipants} Expected',
                  style: const TextStyle(fontSize: 14, color: Colors.grey),
                ),
                const Spacer(),
                _buildActionButton(context),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildActionButton(BuildContext context) {
    switch (filter) {
      case EventFilter.upcoming:
        return ElevatedButton.icon(
          onPressed: () {
            // TODO: Navigate to update info screen
            _showComingSoon(context, 'Update Info');
          },
          icon: const Icon(Icons.edit, size: 16),
          label: const Text('Update Info'),
          style: ElevatedButton.styleFrom(
            backgroundColor: Colors.grey,
            foregroundColor: Colors.white,
          ),
        );

      case EventFilter.today:
        return Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            ElevatedButton.icon(
              onPressed: () {
                // TODO: Navigate to update info screen
                _showComingSoon(context, 'Update Info');
              },
              icon: const Icon(Icons.edit, size: 16),
              label: const Text('Info'),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.grey,
                foregroundColor: Colors.white,
              ),
            ),
            const SizedBox(width: 8),
            ElevatedButton.icon(
              onPressed: () {
                // TODO: Navigate to AI headcount screen
                _showComingSoon(context, 'AI Headcount');
              },
              icon: const Icon(Icons.camera_alt, size: 16),
              label: const Text('Headcount'),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blue,
                foregroundColor: Colors.white,
              ),
            ),
          ],
        );

      case EventFilter.completed:
        if (event.aiCount != null && event.aiCount! > 0) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.check_circle, color: Colors.green, size: 16),
                  const SizedBox(width: 4),
                  Text(
                    '${event.aiCount} Counted',
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      color: Colors.green,
                    ),
                  ),
                ],
              ),
              if (event.confidence != null)
                Text(
                  'Confidence: ${(event.confidence! * 100).toStringAsFixed(0)}%',
                  style: const TextStyle(
                    fontSize: 12,
                    color: Colors.grey,
                  ),
                ),
            ],
          );
        } else {
          return ElevatedButton.icon(
            onPressed: () {
              // TODO: Navigate to AI headcount screen
              _showComingSoon(context, 'Upload & Count');
            },
            icon: const Icon(Icons.upload, size: 16),
            label: const Text('Upload & Count'),
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.blue,
              foregroundColor: Colors.white,
            ),
          );
        }
    }
  }

  void _showComingSoon(BuildContext context, String feature) {
    if (feature == 'AI Headcount' || feature == 'Upload & Count') {
      // Navigate to camera screen for AI headcount
      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (context) => CameraScreen(event: event),
        ),
      );
    } else if (feature == 'Update Info') {
      // Navigate to event details screen
      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (context) => EventDetailsScreen(event: event),
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('$feature feature coming soon'),
          duration: const Duration(seconds: 2),
        ),
      );
    }
  }
}