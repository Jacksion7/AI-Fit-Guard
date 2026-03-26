# AI FitGuard - Technical Implementation Guide

## 1. Selected Open-Source AI Models

Based on your project proposal, here are the best free and open-source choices:

### A. Pose Estimation (Exercise Correction)
*   **Model**: **MoveNet** (specifically `MoveNet.SinglePose.Lightning`)
*   **Source**: Google / TensorFlow.js Models
*   **License**: Apache 2.0 (Free for commercial/private use)
*   **Why**: It's designed specifically for the browser (Edge AI), offers sub-millisecond latency (30+ FPS on laptops), and detects 17 key body points needed for form correction.

### B. Object Detection (Food Analysis)
*   **Model**: **YOLOv8** (Nano version: `yolov8n`)
*   **Source**: Ultralytics
*   **License**: AGPL-3.0 (Requires your project to be open-source, which aligns with your FOSS goal)
*   **Why**: State-of-the-art accuracy/speed trade-off. The "Nano" version is small (~6MB) and runs reasonably well in browsers when converted to TF.js format.

### C. Nutritional Data
*   **Service**: **Open Food Facts API**
*   **License**: ODbL (Open Database License)
*   **Why**: Free, massive global database, requires no authentication for basic queries.

---

## 2. Project Structure (Placement in TRAE)

To keep the project modular and maintainable, we recommend the following React + Vite structure:

```text
AI FitGuard/
├── public/
│   ├── models/                 # Store converted local models here
│   │   └── yolov8n_web_model/  # YOLOv8 TF.js model files
│   └── ...
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── ai/                 # Dedicated AI Logic
│   │   │   ├── PoseDetector.jsx    # MoveNet integration
│   │   │   ├── FoodScanner.jsx     # YOLOv8 integration
│   │   │   └── CameraFeed.jsx      # Shared webcam component
│   │   ├── dashboard/
│   │   └── ...
│   ├── services/
│   │   ├── nutritionApi.js     # Open Food Facts API wrapper
│   │   └── correctionLogic.js  # Math for calculating angles/errors
│   ├── utils/
│   │   └── aiHelpers.js        # Post-processing (NMS) for YOLO
│   └── App.jsx
├── package.json
└── vite.config.js
```

---

## 3. How to Use (Implementation Steps)

### Step 1: Install Dependencies
Run these commands in your terminal:

```bash
# Core Framework
npm create vite@latest . -- --template react
npm install

# TensorFlow.js & MoveNet
npm install @tensorflow/tfjs @tensorflow-models/pose-detection @tensorflow/tfjs-backend-webgl

# UI & Utils
npm install react-webcam axios
```

### Step 2: Implementing MoveNet (Pose)
In `src/components/ai/PoseDetector.jsx`:

```javascript
import * as poseDetection from '@tensorflow-models/pose-detection';
import * as tf from '@tensorflow/tfjs-core';
// Register WebGL backend
import '@tensorflow/tfjs-backend-webgl';

const runMoveNet = async (videoElement) => {
  await tf.ready();
  const detector = await poseDetection.createDetector(
    poseDetection.SupportedModels.MoveNet,
    { modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING }
  );

  const poses = await detector.estimatePoses(videoElement);
  return poses; // Contains keypoints (nose, shoulders, elbows, etc.)
};
```

### Step 3: Implementing YOLOv8 (Food)
**Prerequisite**: You must convert the YOLOv8 model to TF.js format using Python first:
`yolo export model=yolov8n.pt format=tfjs` -> resulting folder goes to `public/models/`.

In `src/components/ai/FoodScanner.jsx`:

```javascript
import * as tf from '@tensorflow/tfjs';

const loadYolo = async () => {
  return await tf.loadGraphModel('/models/yolov8n_web_model/model.json');
};

const detectFood = async (model, imageElement) => {
  // Preprocess image (resize to 640x640, normalize to 0-1)
  const tensor = tf.tidy(() => {
    return tf.browser.fromPixels(imageElement)
      .resizeNearestNeighbor([640, 640])
      .div(255.0)
      .expandDims(0);
  });
  
  const predictions = await model.executeAsync(tensor);
  // Note: Requires post-processing (NMS) to get final boxes
  return predictions;
};
```

### Step 4: Connecting to Nutrition API
In `src/services/nutritionApi.js`:

```javascript
const getProductInfo = async (barcode) => {
  const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
  return await response.json();
};
```
