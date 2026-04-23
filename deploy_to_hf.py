"""
Deployment script for Hugging Face Spaces.
Run this once to create and push the Space.

Usage:
    1. First, create a Hugging Face account at https://huggingface.co
    2. Create a token at https://huggingface.co/settings/tokens (with 'write' permission)
    3. Run: python deploy_to_hf.py
"""

import os
import subprocess
import sys

def main():
    print("=" * 60)
    print("  Panorama Object Detection - HuggingFace Spaces Deployer")
    print("=" * 60)

    # Check if HF CLI is available
    try:
        from huggingface_hub import HfApi, login
    except ImportError:
        print("\nInstalling huggingface_hub...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "huggingface_hub"])
        from huggingface_hub import HfApi, login

    # Login
    print("\n[Step 1] Login to Hugging Face")
    print("If you don't have a token, create one at: https://huggingface.co/settings/tokens")
    print("Make sure to select 'Write' permission.\n")
    login()

    api = HfApi()
    user_info = api.whoami()
    username = user_info['name']
    print(f"\nLogged in as: {username}")

    # Space name
    space_name = "panorama-object-detection"
    repo_id = f"{username}/{space_name}"

    # Create or get Space
    print(f"\n[Step 2] Creating Space: {repo_id}")
    try:
        api.create_repo(
            repo_id=repo_id,
            repo_type="space",
            space_sdk="docker",
            exist_ok=True,
            private=False
        )
        print(f"Space created/found: https://huggingface.co/spaces/{repo_id}")
    except Exception as e:
        print(f"Error creating space: {e}")
        return

    # Upload all files from the deploy directory
    print(f"\n[Step 3] Uploading files to {repo_id}...")
    deploy_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "deploy")

    if not os.path.exists(deploy_dir):
        print(f"Error: deploy/ directory not found at {deploy_dir}")
        return

    api.upload_folder(
        folder_path=deploy_dir,
        repo_id=repo_id,
        repo_type="space",
        commit_message="Deploy Panorama Object Detection app",
    )

    print("\n" + "=" * 60)
    print("  DEPLOYMENT SUCCESSFUL!")
    print("=" * 60)
    print(f"\n  Your app will be live at:")
    print(f"  https://huggingface.co/spaces/{repo_id}")
    print(f"\n  Note: First build may take 3-5 minutes.")
    print(f"  Check build logs at:")
    print(f"  https://huggingface.co/spaces/{repo_id}/logs/build")
    print("=" * 60)


if __name__ == "__main__":
    main()
