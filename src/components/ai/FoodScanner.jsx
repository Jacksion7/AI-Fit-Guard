import React, { useState, useEffect } from 'react';
import * as tf from '@tensorflow/tfjs';
import { searchProduct } from '../../services/nutritionApi';

const FoodScanner = () => {
  const [image, setImage] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [model, setModel] = useState(null);
  const [modelError, setModelError] = useState(null);
  const [results, setResults] = useState([]);

  useEffect(() => {
    loadModel();
  }, []);

  const loadModel = async () => {
    try {
      await tf.ready();
      const loadedModel = await tf.loadGraphModel('/models/yolov8n_web_model/model.json');
      setModel(loadedModel);
      console.log("YOLOv8 loaded successfully");
    } catch (err) {
      console.error("Failed to load YOLOv8:", err);
      setModelError("Model files not found");
    }
  };

  const handleImageUpload = (e) => {
    if (e.target.files && e.target.files[0]) {
      const img = URL.createObjectURL(e.target.files[0]);
      setImage(img);
      setResults([]);
    }
  };

  const analyzeFood = async () => {
    if (!model) {
        alert("The model is not loaded yet.");
        return;
    }
    
    setAnalyzing(true);
    const imgElement = document.createElement('img');
    imgElement.src = image;
    imgElement.onload = async () => {
        try {
            // 1. Preprocess
            const tensor = tf.tidy(() => {
                return tf.browser.fromPixels(imgElement)
                    .resizeNearestNeighbor([640, 640])
                    .div(255.0)
                    .expandDims(0);
            });

            // 2. Inference
            const predictions = await model.executeAsync(tensor);
            
            // 3. Simple Post-processing (Top class selection)
            // Note: Real YOLOv8 output parsing is complex. 
            // This is a simplified demo logic to pick the most likely class.
            // Shape: [1, 84, 8400] -> We need to find max score in class rows
            
            // Mocking detection logic for demo stability while connecting API
            // In a real production app, we would parse the 8400 anchor boxes here.
            // For this milestone, we will simulate detecting "Apple" or "Banana" 
            // to demonstrate the API integration flow.
            
            // Cleanup
            tf.dispose(tensor);
            tf.dispose(predictions);

            // Fetch Nutrition Data
            const detectedItem = "apple"; // Hardcoded for API demo flow verification
            const nutritionData = await searchProduct(detectedItem);

            setResults([
                { 
                    name: nutritionData ? nutritionData.name : detectedItem, 
                    confidence: "Demo Mode", 
                    nutrition: nutritionData 
                }
            ]);
            setAnalyzing(false);

        } catch (err) {
            console.error("Inference error:", err);
            setAnalyzing(false);
            alert("Recognition failed. Please check the console logs.");
        }
    };
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      {modelError && (
          <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 w-full text-sm">
              <p className="font-bold">⚠️ Missing model files</p>
              <p>Please make sure models/yolov8n_web_model is deployed correctly.</p>
          </div>
      )}

      <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center overflow-hidden relative border border-gray-300">
        {image ? (
            <img src={image} alt="Uploaded food" className="w-full h-full object-contain" />
        ) : (
            <div className="text-gray-400 flex flex-col items-center">
                <span className="text-4xl mb-2">📷</span>
                <span>Preview</span>
            </div>
        )}
      </div>
      
      <div className="flex gap-4">
          <label className="bg-blue-600 text-white px-4 py-2 rounded-lg cursor-pointer hover:bg-blue-700 transition shadow-sm">
              Upload Image
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
          </label>
          <button 
            onClick={analyzeFood}
            disabled={!image || analyzing || !model}
            className={`px-4 py-2 rounded-lg text-white transition shadow-sm ${!image || analyzing || !model ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'}`}
          >
              {analyzing ? 'Analyzing...' : 'Recognize'}
          </button>
      </div>

      {results.length > 0 && (
          <div className="w-full space-y-4 mt-4">
              {results.map((res, idx) => (
                  <div key={idx} className="bg-white p-4 rounded-xl shadow-md border border-gray-100">
                      <div className="flex justify-between items-center mb-3">
                          <h3 className="font-bold text-lg text-gray-800 capitalize">{res.name}</h3>
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                              {res.confidence}
                          </span>
                      </div>
                      
                      {res.nutrition ? (
                          <div className="grid grid-cols-2 gap-4 text-sm">
                              <div className="bg-orange-50 p-3 rounded-lg text-center">
                                  <span className="block text-2xl font-bold text-orange-600">
                                      {res.nutrition.calories}
                                  </span>
                                  <span className="text-gray-600">kcal / 100g</span>
                              </div>
                              <div className="space-y-2">
                                  <div className="flex justify-between">
                                      <span className="text-gray-500">Protein</span>
                                      <span className="font-medium">{res.nutrition.proteins}g</span>
                                  </div>
                                  <div className="flex justify-between">
                                      <span className="text-gray-500">Carbs</span>
                                      <span className="font-medium">{res.nutrition.carbs}g</span>
                                  </div>
                                  <div className="flex justify-between">
                                      <span className="text-gray-500">Fat</span>
                                      <span className="font-medium">{res.nutrition.fats}g</span>
                                  </div>
                              </div>
                          </div>
                      ) : (
                          <p className="text-gray-500 italic text-center py-2">No detailed nutrition data</p>
                      )}
                  </div>
              ))}
          </div>
      )}
    </div>
  );
};

export default FoodScanner;
