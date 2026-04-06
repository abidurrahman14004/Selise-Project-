import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Navbar from './components/layout/Navbar';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPassword from './pages/ForgotPassword';
import CoursesCatalog from './pages/CoursesCatalog';
import CourseDetail from './pages/CourseDetail';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import StudentDashboard from './pages/StudentDashboard';
import InstructorDashboard from './pages/InstructorDashboard';
import AdminPanel from './pages/AdminPanel';
import LessonView from './pages/LessonView';
import QuizPage from './pages/QuizPage';
import CertificatePage from './pages/CertificatePage';
import CourseBuilder from './pages/CourseBuilder';
import ProfilePage from './pages/ProfilePage';

// Styles
import './styles/variables.css';
import './styles/global.css';

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <div className="app">
            <Navbar />
            <main className="main-content">
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/courses" element={<CoursesCatalog />} />
                <Route path="/courses/:id" element={<CourseDetail />} />
                <Route path="/cart" element={<CartPage />} />

                {/* Protected Student Routes */}
                <Route element={<ProtectedRoute role="student" />}>
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/dashboard" element={<StudentDashboard />} />
                  <Route path="/learn/:courseId/:lessonId" element={<LessonView />} />
                  <Route path="/quiz/:courseId" element={<QuizPage />} />
                  <Route path="/certificate/:id" element={<CertificatePage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                </Route>

                {/* Protected Instructor Routes */}
                <Route element={<ProtectedRoute role="instructor" />}>
                  <Route path="/instructor" element={<InstructorDashboard />} />
                  <Route path="/instructor/course/new" element={<CourseBuilder />} />
                  <Route path="/instructor/course/:id/edit" element={<CourseBuilder />} />
                </Route>

                {/* Protected Admin Routes */}
                <Route element={<ProtectedRoute role="admin" />}>
                  <Route path="/admin" element={<AdminPanel />} />
                </Route>

                {/* Fallback */}
                <Route path="*" element={<LandingPage />} />
              </Routes>
            </main>
          </div>
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
