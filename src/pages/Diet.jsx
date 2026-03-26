import React from 'react';
import FoodScanner from '../components/ai/FoodScanner';

const Diet = () => {
  return (
    <div className="space-y-6">
      <header className="border-b pb-4">
        <h1 className="text-3xl font-bold text-gray-800">Smart Diet Analysis</h1>
        <p className="text-gray-500 mt-2">Upload or capture a food photo. The system will identify items and estimate calories.</p>
      </header>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
           <h2 className="text-xl font-bold mb-4 text-gray-800 flex items-center gap-2">
             📷 Image Capture
           </h2>
           <div className="min-h-[400px] bg-gray-50 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300">
             <FoodScanner />
           </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
           <h2 className="text-xl font-bold mb-4 text-gray-800 flex items-center gap-2">
             📊 Nutrition Report
           </h2>
           <div className="space-y-4">
             <div className="p-6 bg-blue-50 rounded-lg border border-blue-100 text-center">
                <p className="text-blue-600 font-medium">No data yet</p>
                <p className="text-sm text-blue-400 mt-1">Upload or capture a food image to begin</p>
             </div>
             
             {/* Placeholder for results */}
             <div className="opacity-50 pointer-events-none filter blur-sm select-none">
                <h3 className="font-semibold mb-2">Example results:</h3>
                <ul className="space-y-2">
                    <li className="flex justify-between border-b pb-2">
                        <span>🍎 Apple</span>
                        <span className="font-mono">52 kcal</span>
                    </li>
                    <li className="flex justify-between border-b pb-2">
                        <span>🥚 Egg</span>
                        <span className="font-mono">155 kcal</span>
                    </li>
                </ul>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Diet;
