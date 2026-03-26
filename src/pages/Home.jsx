import React from 'react';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div className="text-center space-y-12 py-10">
      <section className="space-y-6">
        <h1 className="text-6xl font-extrabold text-gray-900 tracking-tight">AI FitGuard</h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
          Your always-on virtual coach. Real-time pose correction and smart diet analysis powered by computer vision to help you train safely and effectively.
        </p>
      </section>

      <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
        <div className="bg-white p-10 rounded-2xl shadow-lg hover:shadow-2xl transition duration-300 border border-gray-100">
          <div className="text-5xl mb-6">🏋️‍♂️</div>
          <h2 className="text-3xl font-bold mb-4 text-blue-600">Smart Workout</h2>
          <p className="text-gray-600 mb-8 text-lg">
            Real-time pose tracking with MoveNet. No wearables needed—use your browser camera for guided form feedback and rep counting.
          </p>
          <Link to="/workout" className="inline-block bg-blue-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-blue-700 transition shadow-md hover:shadow-lg">
            Start Training
          </Link>
        </div>

        <div className="bg-white p-10 rounded-2xl shadow-lg hover:shadow-2xl transition duration-300 border border-gray-100">
          <div className="text-5xl mb-6">🥗</div>
          <h2 className="text-3xl font-bold mb-4 text-green-600">Diet Analysis</h2>
          <p className="text-gray-600 mb-8 text-lg">
            Food recognition with YOLOv8. Upload a photo to identify items and estimate nutrition to better manage daily intake.
          </p>
          <Link to="/diet" className="inline-block bg-green-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-green-700 transition shadow-md hover:shadow-lg">
            Analyze Diet
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Home;
