import 'dart:io';
import 'dart:typed_data';
import 'package:camera/camera.dart';
import 'package:image/image.dart' as img;
import 'package:path_provider/path_provider.dart';
import 'package:path/path.dart' as path;
import 'package:geolocator/geolocator.dart';
import 'package:permission_handler/permission_handler.dart';

class CameraService {
  static List<CameraDescription>? _cameras;
  static CameraController? _controller;

  // Initialize cameras
  static Future<void> initializeCameras() async {
    try {
      _cameras = await availableCameras();
    } catch (e) {
      throw Exception('Failed to initialize cameras: $e');
    }
  }

  // Get available cameras
  static List<CameraDescription>? get cameras => _cameras;

  // Initialize camera controller
  static Future<CameraController> initializeController({
    CameraDescription? camera,
    ResolutionPreset resolution = ResolutionPreset.high,
  }) async {
    if (_cameras == null || _cameras!.isEmpty) {
      throw Exception('No cameras available');
    }

    final selectedCamera = camera ?? _cameras!.first;
    _controller = CameraController(selectedCamera, resolution);

    await _controller!.initialize();
    return _controller!;
  }

  // Take a picture
  static Future<File> takePicture() async {
    if (_controller == null || !_controller!.value.isInitialized) {
      throw Exception('Camera not initialized');
    }

    try {
      final XFile picture = await _controller!.takePicture();
      return File(picture.path);
    } catch (e) {
      throw Exception('Failed to take picture: $e');
    }
  }

  // Request camera permission
  static Future<bool> requestCameraPermission() async {
    final status = await Permission.camera.request();
    return status.isGranted;
  }

  // Request location permission
  static Future<bool> requestLocationPermission() async {
    final status = await Permission.location.request();
    return status.isGranted;
  }

  // Get current location
  static Future<Position?> getCurrentLocation() async {
    try {
      final hasPermission = await requestLocationPermission();
      if (!hasPermission) return null;

      final position = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
        timeLimit: const Duration(seconds: 5),
      );
      return position;
    } catch (e) {
      // Log error in production-safe way
      // print('Failed to get location: $e');
      return null;
    }
  }

  // Compress and process image
  static Future<ProcessedImage> processImage(File imageFile) async {
    try {
      // Read image file
      final bytes = await imageFile.readAsBytes();
      final image = img.decodeImage(bytes);

      if (image == null) {
        throw Exception('Failed to decode image');
      }

      // Resize image for API submission (max 1024px on longest side)
      img.Image resizedImage = image;
      if (image.width > 1024 || image.height > 1024) {
        if (image.width > image.height) {
          resizedImage = img.copyResize(image, width: 1024);
        } else {
          resizedImage = img.copyResize(image, height: 1024);
        }
      }

      // Encode as JPEG with compression
      final compressedBytes = img.encodeJpg(resizedImage, quality: 85);

      // Save processed image
      final directory = await getTemporaryDirectory();
      final processedPath = path.join(
        directory.path,
        'processed_${DateTime.now().millisecondsSinceEpoch}.jpg',
      );
      final processedFile = File(processedPath);
      await processedFile.writeAsBytes(compressedBytes);

      return ProcessedImage(
        originalFile: imageFile,
        processedFile: processedFile,
        bytes: Uint8List.fromList(compressedBytes),
        width: resizedImage.width,
        height: resizedImage.height,
      );
    } catch (e) {
      throw Exception('Failed to process image: $e');
    }
  }

  // Dispose camera controller
  static Future<void> dispose() async {
    await _controller?.dispose();
    _controller = null;
  }
}

class ProcessedImage {
  final File originalFile;
  final File processedFile;
  final Uint8List bytes;
  final int width;
  final int height;

  ProcessedImage({
    required this.originalFile,
    required this.processedFile,
    required this.bytes,
    required this.width,
    required this.height,
  });
}