import os
import uuid
import json
from flask import Flask, render_template, request, jsonify, send_from_directory
from ultralytics import YOLO
from PIL import Image

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = 'static/uploads'
app.config['RESULTS_FOLDER'] = 'static/results'
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max

# Create directories
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['RESULTS_FOLDER'], exist_ok=True)

# Load model once at startup
MODEL_PATH = 'model.pt'
print(f"Loading YOLO model from {MODEL_PATH}...")
model = YOLO(MODEL_PATH)
print("Model loaded successfully!")

# Class colors for consistent display
CLASS_COLORS = {
    "BUILDINGS": "#FF6B6B", "ACCIDENT_BOX": "#FF4757", "SHOP": "#FFA502",
    "PLOT": "#ECCC68", "POTHOLE": "#FF7F50", "WASTE": "#A4B0BE",
    "ELECTRIC BOX": "#747D8C", "WALL": "#57606F", "UNDER PASS": "#5352ED",
    "PILLAR": "#3742FA", "BRIDGE": "#70A1FF", "TRUCK": "#1E90FF",
    "BUS": "#FF6348", "HT LINE": "#FFC312", "MOBILE TOWER": "#C44569",
    "2 WHEELER": "#F78FB3", "3 WHEELER": "#3DC1D3", "AUTO": "#E056A0",
    "CAR": "#00D2D3", "OAB": "#54A0FF", "Lane_Paint": "#F8A5C2",
    "ELECTRIC POLE": "#778CA3", "STREET LIGHT": "#F7D794", "SIGNAL BOARD": "#E77F67",
    "TRAFFIC SIGNAL": "#CF6A87", "BUS STAND": "#786FA6", "TREE": "#2ED573",
    "PERSON": "#FD79A8", "UNDEFINED OBJECT": "#636E72"
}


@app.route('/')
def index():
    dist_index = os.path.join('frontend', 'dist', 'index.html')
    if os.path.exists(dist_index):
        return send_from_directory(os.path.join('frontend', 'dist'), 'index.html')
    return render_template('index.html')


@app.route('/assets/<path:path>')
def serve_assets(path):
    return send_from_directory(os.path.join('frontend', 'dist', 'assets'), path)


@app.route('/<path:path>')
def serve_root_files(path):
    dist_path = os.path.join('frontend', 'dist', path)
    if os.path.exists(dist_path):
        return send_from_directory(os.path.join('frontend', 'dist'), path)
    
    dist_index = os.path.join('frontend', 'dist', 'index.html')
    if os.path.exists(dist_index):
        return send_from_directory(os.path.join('frontend', 'dist'), 'index.html')
    return render_template('index.html')


@app.route('/detect', methods=['POST'])
def detect():
    if 'image' not in request.files:
        return jsonify({'error': 'No image file provided'}), 400

    file = request.files['image']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    # Generate unique filename
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ['.jpg', '.jpeg', '.png', '.bmp', '.webp']:
        return jsonify({'error': 'Unsupported image format. Use JPG, PNG, BMP, or WebP.'}), 400

    unique_id = str(uuid.uuid4())[:8]
    filename = f"{unique_id}{ext}"
    upload_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(upload_path)

    # Get confidence threshold from request
    conf_threshold = float(request.form.get('confidence', 0.25))

    # Run inference
    results = model.predict(
        source=upload_path,
        conf=conf_threshold,
        imgsz=640,
        save=False,
        verbose=False
    )

    result = results[0]

    # Save annotated image
    annotated = result.plot(line_width=2, font_size=14)
    result_filename = f"result_{unique_id}.jpg"
    result_path = os.path.join(app.config['RESULTS_FOLDER'], result_filename)

    # Convert BGR to RGB for saving
    from cv2 import cvtColor, COLOR_BGR2RGB, imwrite
    imwrite(result_path, annotated)

    # Extract detection details
    detections = []
    class_counts = {}

    if result.boxes is not None and len(result.boxes) > 0:
        for box in result.boxes:
            cls_id = int(box.cls[0])
            cls_name = result.names[cls_id]
            confidence = float(box.conf[0])
            bbox = box.xyxy[0].tolist()

            detections.append({
                'class': cls_name,
                'confidence': round(confidence, 3),
                'bbox': [round(v, 1) for v in bbox],
                'color': CLASS_COLORS.get(cls_name, '#636E72')
            })

            class_counts[cls_name] = class_counts.get(cls_name, 0) + 1

    # Sort class counts by frequency
    sorted_counts = dict(sorted(class_counts.items(), key=lambda x: x[1], reverse=True))

    # Get image dimensions
    img = Image.open(upload_path)
    img_width, img_height = img.size

    response = {
        'success': True,
        'original_image': f'/static/uploads/{filename}',
        'result_image': f'/static/results/{result_filename}',
        'total_objects': len(detections),
        'class_counts': sorted_counts,
        'detections': detections,
        'image_size': {'width': img_width, 'height': img_height},
        'class_colors': {k: CLASS_COLORS.get(k, '#636E72') for k in sorted_counts.keys()}
    }

    return jsonify(response)


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
