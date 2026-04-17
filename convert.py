import os
import json
import shutil
from pathlib import Path
from sklearn.model_selection import train_test_split
from tqdm import tqdm

# =============================================================================
# CONFIGURATION - Add new datasets here
# =============================================================================
# Each dataset entry: { "annotations": path_to_json, "images": path_to_images_folder }
DATASETS = [
    {
        "name": "Dataset 1 (Rampur Garden Bareilly)",
        "annotations": "dataset/dataset_1/annotations/annotations.json",
        "images": "dataset/dataset_1/raw_images"
    },
    {
        "name": "Dataset 2",
        "annotations": "dataset/dataset_2/annotations/annotation2.json",
        "images": "dataset/dataset_2/raw_images"
    },
    # To add more datasets, just copy the block above and change paths:
    # {
    #     "name": "Dataset 3",
    #     "annotations": "dataset/dataset_3/annotations/annotations.json",
    #     "images": "dataset/dataset_3/raw_images"
    # },
]

OUTPUT_DIR = "yolo_dataset"

# Class Mapping exactly as specified (29 classes)
CLASSES = [
    "BUILDINGS", "ACCIDENT_BOX", "SHOP", "PLOT", "POTHOLE", "WASTE", 
    "ELECTRIC BOX", "WALL", "UNDER PASS", "PILLAR", "BRIDGE", "TRUCK", 
    "BUS", "HT LINE", "MOBILE TOWER", "2 WHEELER", "3 WHEELER", 
    "AUTO", "CAR", "OAB", "Lane_Paint", "ELECTRIC POLE", "STREET LIGHT", 
    "SIGNAL BOARD", "TRAFFIC SIGNAL", "BUS STAND", "TREE", "PERSON", "UNDEFINED OBJECT"
]
CLASS_MAP = {name: idx for idx, name in enumerate(CLASSES)}


def process_single_dataset(dataset_config):
    """Parse one COCO dataset and return merged image info + YOLO annotations."""
    ann_path = dataset_config["annotations"]
    img_dir = dataset_config["images"]
    name = dataset_config["name"]
    
    if not os.path.exists(ann_path):
        print(f"  WARNING: Annotation file not found at {ann_path}. Skipping {name}.")
        return {}, {}
    
    if not os.path.exists(img_dir):
        print(f"  WARNING: Images directory not found at {img_dir}. Skipping {name}.")
        return {}, {}
    
    with open(ann_path, 'r') as f:
        coco_data = json.load(f)
    
    # Map COCO category IDs to our YOLO class IDs
    coco_cat_to_yolo = {}
    for cat in coco_data.get('categories', []):
        cat_name = cat['name']
        if cat_name in CLASS_MAP:
            coco_cat_to_yolo[cat['id']] = CLASS_MAP[cat_name]
    
    # Store image info with the source directory
    images_info = {}
    for img in coco_data.get('images', []):
        # Use a unique key: "dataset_name::filename" to avoid ID collisions across datasets
        unique_key = f"{name}::{img['id']}"
        images_info[unique_key] = {
            'file_name': img['file_name'],
            'width': img['width'],
            'height': img['height'],
            'source_dir': img_dir  # track which folder this image came from
        }
    
    # Build YOLO annotations per image
    yolo_annotations = {key: [] for key in images_info.keys()}
    
    for ann in coco_data.get('annotations', []):
        if ann.get('iscrowd', 0) == 1:
            continue
        
        img_id = ann['image_id']
        cat_id = ann['category_id']
        unique_key = f"{name}::{img_id}"
        
        if cat_id not in coco_cat_to_yolo:
            continue
        if unique_key not in images_info:
            continue
        
        yolo_class_id = coco_cat_to_yolo[cat_id]
        
        # COCO bbox: [x_min, y_min, width, height]
        x_min, y_min, w, h = ann['bbox']
        img_info = images_info[unique_key]
        img_w, img_h = img_info['width'], img_info['height']
        
        # YOLO format: [class_id, x_center, y_center, w, h] (normalized)
        x_center = (x_min + w / 2) / img_w
        y_center = (y_min + h / 2) / img_h
        norm_w = w / img_w
        norm_h = h / img_h
        
        # Clip to [0, 1]
        x_center = max(0.0, min(1.0, x_center))
        y_center = max(0.0, min(1.0, y_center))
        norm_w = max(0.0, min(1.0, norm_w))
        norm_h = max(0.0, min(1.0, norm_h))
        
        yolo_annotations[unique_key].append(
            f"{yolo_class_id} {x_center:.6f} {y_center:.6f} {norm_w:.6f} {norm_h:.6f}"
        )
    
    return images_info, yolo_annotations


def convert_all_datasets():
    """Merge all configured datasets and convert to YOLO format."""
    
    print("=" * 60)
    print("  MULTI-DATASET COCO → YOLO CONVERTER")
    print("=" * 60)
    
    # Merge all datasets
    all_images_info = {}
    all_yolo_annotations = {}
    
    for i, ds in enumerate(DATASETS):
        ann_path = ds["annotations"]
        if not os.path.exists(ann_path):
            print(f"\n[{i+1}/{len(DATASETS)}] {ds['name']} — SKIPPED (no annotations.json found)")
            continue
        
        print(f"\n[{i+1}/{len(DATASETS)}] Processing: {ds['name']}...")
        images_info, yolo_annotations = process_single_dataset(ds)
        
        print(f"  → {len(images_info)} images, {sum(len(v) for v in yolo_annotations.values())} annotations")
        
        all_images_info.update(images_info)
        all_yolo_annotations.update(yolo_annotations)
    
    if not all_images_info:
        print("\nERROR: No valid datasets found! Please add images and annotations.")
        return
    
    total_images = len(all_images_info)
    total_annotations = sum(len(v) for v in all_yolo_annotations.values())
    print(f"\n{'─' * 40}")
    print(f"TOTAL: {total_images} images, {total_annotations} annotations merged")
    print(f"{'─' * 40}")
    
    # Split dataset 80-20
    image_keys = list(all_images_info.keys())
    train_keys, val_keys = train_test_split(image_keys, test_size=0.2, random_state=42)
    
    # Clean previous output and create fresh directories
    if os.path.exists(OUTPUT_DIR):
        shutil.rmtree(OUTPUT_DIR)
    
    for split in ['train', 'val']:
        os.makedirs(os.path.join(OUTPUT_DIR, 'images', split), exist_ok=True)
        os.makedirs(os.path.join(OUTPUT_DIR, 'labels', split), exist_ok=True)
    
    def _save_split(keys, split):
        skipped = 0
        for key in tqdm(keys, desc=f"Saving {split} split"):
            img_info = all_images_info[key]
            file_name = img_info['file_name']
            source_dir = img_info['source_dir']
            
            src_img_path = os.path.join(source_dir, file_name)
            if not os.path.exists(src_img_path):
                skipped += 1
                continue
            
            # Copy image
            dst_img_path = os.path.join(OUTPUT_DIR, 'images', split, file_name)
            
            # Handle filename collisions across datasets
            if os.path.exists(dst_img_path):
                base, ext = os.path.splitext(file_name)
                counter = 1
                while os.path.exists(dst_img_path):
                    file_name = f"{base}_{counter}{ext}"
                    dst_img_path = os.path.join(OUTPUT_DIR, 'images', split, file_name)
                    counter += 1
            
            shutil.copy(src_img_path, dst_img_path)
            
            # Save labels
            labels = all_yolo_annotations[key]
            label_filename = os.path.splitext(file_name)[0] + '.txt'
            dst_label_path = os.path.join(OUTPUT_DIR, 'labels', split, label_filename)
            
            with open(dst_label_path, 'w') as lf:
                lf.write('\n'.join(labels))
        
        if skipped > 0:
            print(f"  Warning: {skipped} images not found in source directory, skipped.")
    
    print(f"\nSplitting: {len(train_keys)} train, {len(val_keys)} val")
    _save_split(train_keys, 'train')
    _save_split(val_keys, 'val')
    
    print(f"\n{'=' * 60}")
    print(f"  Dataset successfully converted and saved to {OUTPUT_DIR}/")
    print(f"  Train: {len(train_keys)} images | Val: {len(val_keys)} images")
    print(f"{'=' * 60}")


if __name__ == "__main__":
    convert_all_datasets()
