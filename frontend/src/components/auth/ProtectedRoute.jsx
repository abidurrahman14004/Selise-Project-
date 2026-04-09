import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPath, requiresProfileCompletion, isProfileSetupComplete } from '../../lib/authRouting';

/**
 * ProtectedRoute — works as a layout route in React Router v6.
 * Usage:
 *   <Route element={<ProtectedRoute allowedRoles={['instructor','admin']} />}>
 *     <Route path="/instructor" element={<InstructorDashboard />} />
 *   </Route>
 *
 * allowedRoles: if omitted, any authenticated user passes.
 */
export default function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  // Still initialising (token validation in flight) — render nothing
  if (loading) return null;

  // Not logged in → send to login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requiresProfileCompletion(user?.role) && !isProfileSetupComplete(user) && location.pathname !== '/profile') {
    return <Navigate to="/profile?complete=1" state={{ from: `${location.pathname}${location.search}` }} replace />;
  }

  // Role restriction enforced
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={getDashboardPath(user?.role)} replace />;
  }

  // Authorised — render nested routes
  return <Outlet />;
}
