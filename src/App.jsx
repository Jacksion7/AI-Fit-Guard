import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home';
import Workout from './pages/Workout';
import WorkoutSelect from './pages/WorkoutSelect';
import WorkoutCatalog from './pages/WorkoutCatalog';
import WorkoutExerciseDetail from './pages/WorkoutExerciseDetail';
import Diet from './pages/Diet';
import Login from './pages/Login';
import Register from './pages/Register';
import History from './pages/History';
import HistoryDetail from './pages/HistoryDetail';
import Admin from './pages/Admin';

function App() {
  return (
    <Router
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <div className="min-h-screen bg-gray-100 flex flex-col font-sans">
        {/* Navigation */}
        <nav className="bg-blue-600 text-white shadow-lg">
          <div className="container mx-auto px-6 py-4 flex justify-between items-center">
            <Link to="/" className="text-2xl font-bold tracking-wide">AI FitGuard</Link>
            <div className="space-x-8 font-medium">
              <Link to="/" className="hover:text-blue-200 transition">Home</Link>
              <Link to="/workout" className="hover:text-blue-200 transition">Workout</Link>
              <Link to="/diet" className="hover:text-blue-200 transition">Diet</Link>
              <Link to="/history" className="hover:text-blue-200 transition">History</Link>
              <Link to="/admin" className="hover:text-blue-200 transition">Admin</Link>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="flex-grow container mx-auto px-6 py-8">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/workout" element={<WorkoutSelect />} />
            <Route path="/workout/:groupId" element={<WorkoutCatalog />} />
            <Route path="/workout/:groupId/:exerciseId" element={<WorkoutExerciseDetail />} />
            <Route path="/workout/session/:exerciseId" element={<Workout />} />
            <Route path="/diet" element={<Diet />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/history" element={<History />} />
            <Route path="/history/:id" element={<HistoryDetail />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </main>

        {/* Footer */}
        <footer className="bg-gray-800 text-gray-400 py-6 text-center">
          <p>&copy; 2026 AI FitGuard Team. Powered by TensorFlow.js & MoveNet.</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
