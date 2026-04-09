import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { GoogleOAuthProvider } from '@react-oauth/google';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Navbar from './components/layout/Navbar';
import { useAuth } from './context/AuthContext';
import { getDashboardPath, requiresProfileCompletion, isProfileSetupComplete } from './lib/authRouting';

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

/**
 * Smart redirect: sends each role to their home dashboard.
 * Used for the root "/" and catch-all "*" routes when user is logged in.
 */
function RoleRedirect() {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <LandingPage />;
  if (requiresProfileCompletion(user?.role) && !isProfileSetupComplete(user)) return <Navigate to="/profile?complete=1" replace />;
  return <Navigate to={getDashboardPath(user?.role)} replace />;
}

function App() {
  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || ''}>
      <AuthProvider>
        <CartProvider>
          <Router>
            <div className="app">
              <Navbar />
              <main className="main-content">
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<RoleRedirect />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/courses" element={<CoursesCatalog />} />
                  <Route path="/courses/:id" element={<CourseDetail />} />
                  <Route path="/cart" element={<CartPage />} />

                  {/* ── STUDENT routes ── */}
                  <Route element={<ProtectedRoute allowedRoles={['student', 'instructor']} />}>
                    <Route path="/dashboard"               element={<StudentDashboard />} />
                    <Route path="/checkout"                element={<CheckoutPage />} />
                    <Route path="/learn/:courseId/:lessonId" element={<LessonView />} />
                    <Route path="/quiz/:courseId"          element={<QuizPage />} />
                    <Route path="/certificate/:id"        element={<CertificatePage />} />
                    <Route path="/profile"                element={<ProfilePage />} />
                  </Route>

                  {/* ── INSTRUCTOR routes ── */}
                  <Route element={<ProtectedRoute allowedRoles={['instructor']} />}>
                    <Route path="/instructor"                     element={<InstructorDashboard />} />
                    <Route path="/instructor/course/new"          element={<CourseBuilder />} />
                    <Route path="/instructor/course/:id/edit"     element={<CourseBuilder />} />
                  </Route>

                  {/* ── ADMIN routes ── */}
                  <Route element={<ProtectedRoute allowedRoles={['admin', 'super_admin']} />}>
                    <Route path="/admin" element={<AdminPanel />} />
                  </Route>

                  {/* Fallback — smart redirect per role */}
                  <Route path="*" element={<RoleRedirect />} />
                </Routes>
              </main>
            </div>
          </Router>
        </CartProvider>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}

export default App;
