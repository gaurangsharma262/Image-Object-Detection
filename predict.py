import os
from ultralytics import YOLO

def main():
    # Define model and test directory paths
    model_path = 'runs/detect/train2/weights/best.pt'
    test_images_dir = 'test_images'
    
    # 1. Validation Checks
    if not os.path.exists(model_path):
        print(f"Error: Trained model not found at {model_path}.")
        print("Please ensure you have completed training (`python train.py`) before running inference.")
        return
    
    if not os.path.exists(test_images_dir):
        print(f"Directory '{test_images_dir}' not found. Creating it...")
        os.makedirs(test_images_dir)
        print(f"⚠️ Please place your panorama images into '{test_images_dir}/' and run this script again.")
        return

    # 2. Load the trained YOLO model
    print("Loading optimized YOLOv8 model weights...")
    model = YOLO(model_path)

    # 3. Perform Inference
    print(f"Running object detection on images in '{test_images_dir}/'...")
    results = model.predict(
        source=test_images_dir,
        save=True,          # Output inferred images with drawn bounding boxes
        save_txt=True,      # Export text files of prediction geometries
        save_conf=True,     # Include inference confidence intervals in txt files
        imgsz=640           # Maintain consistency with training resolution
    )
    
    print("\n✅ Inference completed successfully.")
    print("Check the 'runs/detect/predict/' directory to view the annotated panoramas.")

if __name__ == '__main__':
    main()
