import os
from ultralytics import YOLO

def main():
    # 1. Check if YOLO dataset exists
    if not os.path.exists('yolo_dataset'):
        print("Error: yolo_dataset not found. Please run convert.py first to prepare the data.")
        return

    # 1.5 Check if pretrained model exists
    pretrained_model = 'model.pt'
    if not os.path.exists(pretrained_model):
        raise FileNotFoundError(f"Error: {pretrained_model} not found in the root directory. Please provide it before training.")

    print(f"Initializing YOLO detection architecture and transferring weights from {pretrained_model}...")
    # The loaded best.pt is a YOLO11x-seg segmentation model, but we need an Object Detection pipeline.
    # We initialize a blank YOLO11x detection model and transfer the compatible backbone weights from best.pt.
    model = YOLO('yolo11x.yaml')
    model.load(pretrained_model)

    # 2. Fine-tune the model
    print("Starting fine-tuning pipeline...")
    results = model.train(
        data='data.yaml',      # Path to dataset config
        task='detect',         # Explicitly force Object Detection (overrides segmentation weights)
        epochs=50,             # Number of epochs for fine-tuning
        imgsz=640,             # Image size (panoramic images, resized for YOLO processing)
        batch=4,               # Batch size (reduced for GTX 1650 4GB VRAM)
        lr0=0.001,             # Lower learning rate dedicated for fine-tuning 
        name='train',          # Project name/folder (saving to runs/detect/train/)
        save=True,             # Save best model weights automatically
        device='cpu',          # Use CPU for training
        workers=4,             # Optional: use multiple threads for dataloading
        patience=10            # Optional: early stopping factor
    )

    print("\nTraining completed.")
    print("Best model weights are saved at: runs/detect/train/weights/best.pt")
    # For consistency, you can copy it to the root as model.pt
    import shutil
    shutil.copy('runs/detect/train/weights/best.pt', 'model.pt')
    print("Updated root model.pt with newly trained weights.")

if __name__ == '__main__':
    main()
