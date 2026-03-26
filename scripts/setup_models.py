import os
import shutil
import sys
import subprocess

def install(package):
    print(f"📦 Installing {package}...")
    try:
        # Use Tsinghua mirror for faster download in China
        subprocess.check_call([
            sys.executable, "-m", "pip", "install", package,
            "-i", "https://pypi.tuna.tsinghua.edu.cn/simple"
        ])
        print(f"✅ {package} installed.")
    except subprocess.CalledProcessError as e:
        print(f"❌ Failed to install {package}: {e}")
        raise e

def main():
    print("🚀 Starting AI Model Setup (using Tsinghua Mirror)...")
    
    # 1. Install dependencies
    dependencies = ["ultralytics", "tensorflowjs"]
    for dep in dependencies:
        try:
            __import__(dep)
            print(f"✅ {dep} found.")
        except ImportError:
            try:
                install(dep)
            except Exception as e:
                print(f"❌ Critical dependency {dep} failed to install.")
                return

    from ultralytics import YOLO

    # 2. Define paths
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    public_models_dir = os.path.join(project_root, "public", "models")
    
    if not os.path.exists(public_models_dir):
        os.makedirs(public_models_dir)

    # 3. Export YOLOv8n
    print("🔄 Downloading and converting YOLOv8n model...")
    try:
        model = YOLO("yolov8n.pt")
        # Export to TF.js format
        print("⏳ Exporting to TF.js format (this might take a minute)...")
        model.export(format="tfjs")
        
        source_dir = "yolov8n_web_model"
        target_dir = os.path.join(public_models_dir, "yolov8n_web_model")
        
        if os.path.exists(target_dir):
            shutil.rmtree(target_dir)
            
        if os.path.exists(source_dir):
            shutil.move(source_dir, target_dir)
            print(f"✅ Model placed at: {target_dir}")
        else:
            print(f"❌ Export failed: {source_dir} not found after export.")
            return
        
        # Cleanup
        if os.path.exists("yolov8n.pt"):
            os.remove("yolov8n.pt")
            
    except Exception as e:
        print(f"❌ Error during model export: {e}")
        import traceback
        traceback.print_exc()
        return

    print("\n🎉 Setup Complete! You can now use the Diet Analysis feature.")

if __name__ == "__main__":
    main()
