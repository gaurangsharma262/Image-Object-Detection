# Panorama Object Detection

## Project Title
**Panorama Object Detection using YOLOv8**

## Problem Statement
The objective of this project is to build a highly accurate, automated object detection pipeline tailored specifically for panoramic images. Identifying objects accurately in ultra-wide panoramic views is crucial for spatial analysis, traffic management, infrastructure assessment, and geographical mapping. Standard models sometimes struggle with the distortion of panoramic lenses, so training natively on annotated panoramic datasets ensures robustness.

## Dataset Description
The dataset provided relies on the universal COCO JSON annotation format. It contains large-scale panoramic images paired with categorical bounding boxes for 29 distinct, real-world classes ranging from vehicles (Cars, Trucks, Buses) to public infrastructure (Buildings, Pillars, Bridges) and environmental markers (Trees, Potholes, Waste).

## Approach
This project operates via a modular, three-stage Machine Learning pipeline using the state-of-the-art **Ultralytics YOLOv8** architecture:

1. **Format Conversion (`convert.py`)**: 
   Since YOLO architectures require a normalized text-based `[class x_center y_center width height]` format, this script parses the original COCO `annotations.json` and converts coordinates efficiently while ensuring constraints. It also automatically shuffles and splits the dataset into a train (80%) and validation (20%) set.
   
2. **Model Training (`train.py`)**: 
   Utilizing Transfer Learning, we fine-tune an ultrafast pretrained YOLOv8-Nano model weight file (`yolov8n.pt`) over 50 epochs against the specific 29 dataset classes. The training run maintains a constant resolution pipeline (`imgsz=640`, `batch=8`).

3. **Production Inference (`predict.py`)**: 
   After evaluating the best performing weights via the validation loop, `predict.py` executes headless inference on entirely new panoramic image samples, permanently saving bounding boxes alongside prediction confidence metrics natively to disk.

---

## How to Run (Step-by-Step)

### Step 1: Install Dependencies
First, ensure your environment has the ML prerequisites installed:
```bash
pip install -r requirements.txt
```

### Step 2: Prepare Raw Dataset
Ensure your raw images are placed in `dataset/images/` and your COCO annotations file is accurately placed at `dataset/annotations/annotations.json`.

### Step 3: Convert COCO Format to YOLO Format
Run the data wrangling script. It maps the 29 custom classes, parses bounding boxes, creates splits, and generates a new `yolo_dataset/` directory.
```bash
python convert.py
```

### Step 4: Train the Custom YOLO Model
Invoke the training script. This script utilizes configuration from `data.yaml`.
```bash
python train.py
```
*Note: Your optimal model weights will be automatically evaluated and saved to `model.pt` (after being copied from runs/detect/train/weights/best.pt).*

### Step 5: Test / Perform Inference
1. Create a `test_images/` folder manually in the root directory.
2. Drop unlabeled, unseen sample panoramic images into `test_images/`.
3. Feed them into the inference script:
```bash
python predict.py
```

### Example Output
When validation/predictions are complete, navigate to the `runs/detect/predict/` folder. For each image processed, you will see your panoramic view drawn with rectangular spatial bounding boxes over elements like `VEHICLES`, `STREET LIGHTS`, and `TREES` with corresponding % confidence scores attached directly above each element.
