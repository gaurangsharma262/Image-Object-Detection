# Panorama Object Detection Project - Educational Guide

## 1. Project Overview
This project is designed to detect 29 different types of objects in **Panoramic (Ultra-Wide) Images**. Panorama images present unique challenges for AI because of their wide aspect ratios and lens distortions at the edges.

The project uses **YOLOv11** (You Only Look Once), which is one of the fastest and most accurate real-time object detection architectures available today.

---

## 2. Why "Panorama" Detection?
Most standard AI models are trained on square or 4:3 images (like phone photos). Panoramic images are:
- **Ultra-Wide**: Objects look smaller and more stretched.
- **Distorted**: Curves appear at the edges.
- **Data Heavy**: They contain much more information than a regular photo.

By fine-tuning a YOLO model specifically on labels for panoramas, we achieve much higher accuracy for urban infrastructure and traffic monitoring.

---

## 3. Core Components

### 🏗️ The Model (`model.pt`)
- This is the "brain" of the project. 
- It contains the **weights** (learned patterns) that allow the AI to recognize things like "Potholes", "Electric Boxes", or "Cars".
- We renamed it from `best.pt` to `model.pt` for clarity.

### 🐍 The Scripts
1. **`app.py`**: The web interface (Flask). It allows you to upload an image and see the results in your browser.
2. **`train.py`**: The "Teacher" script. Use this to train the AI on new data. It takes `model.pt` as a starting point and improves it.
3. **`predict.py`**: A simple testing script to run detection on a folder of images without a web interface.
4. **`convert.py`**: A data-prep script. It converts standard "COCO" annotations into a format that YOLO understands.

---

## 4. The 29 Object Classes
The model is trained to recognize:
- **Infrastructure**: Buildings, Walls, Pillars, Bridges, Under Passes.
- **Traffic**: Cars, Trucks, Buses, Autos, 2 Wheelers, 3 Wheelers.
- **Street Objects**: Electric Poles, Street Lights, Traffic Signals, Signal Boards, Bus Stands.
- **Environment**: Trees, Potholes, Waste.
- **Misc**: Electric Boxes, HT Lines, Mobile Towers, Plot, Shop, etc.

---

## 5. How to Run for Education

### Running the Web App
1. Install requirements: `pip install -r requirements.txt`
2. Start the app: `python app.py`
3. Open `http://localhost:5000` in your browser.
4. Upload a panoramic image to see the AI highlight objects with colored boxes.

### Training the AI
If you want to know how the AI "learned", look at `train.py`. It uses **Transfer Learning**, which means it starts with knowledge of basic shapes and then learns the specific 29 classes from our dataset.

---

## 6. Key Innovations
- **Class-Specific Coloring**: In `app.py`, different objects get different colors (e.g., Red for Accidents, Green for Trees) for better visualization.
- **Confidence Thresholding**: You can adjust how "sure" the AI must be before it shows a box.
- **Docker Ready**: The `deploy/` folder contains a Dockerfile, meaning this project can be hosted on professional cloud platforms like Hugging Face Spaces or AWS easily.
