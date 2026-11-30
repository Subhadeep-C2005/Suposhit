import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { UnauthorizedPage } from '../pages/UnauthorizedPage';

/**
 * Protected Route Guard
 * 
 * - Guards routes that require authentication.
 * - Handles asynchronous session restoration without premature redirects.
 * - Validates role-based authorization against allowedRoles.
 * - Preserves the intended destination when redirecting unauthenticated users to /login.
 * 
 * @param {Object} props
 * @param {string[]} [props.allowedRoles] - Roles permitted to view this route
 * @param {React.ReactNode} [props.children]
 */
export const ProtectedRoute = ({ allowedRoles = [], children }) => {
  const { isAuthenticated, userRole, isRestoringSession } = useAuthStore();
  const location = useLocation();

  // 1. Handle session restoration state (prevents premature redirect on refresh)
  if (isRestoringSession) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <LoadingSpinner size="lg" label="Restoring authenticated session..." />
      </div>
    );
  }

  // 2. Unauthenticated -> Redirect to login with return target
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 3. Role authorization check -> If user role is not permitted, show Unauthorized page
  if (allowedRoles.length > 0 && userRole && !allowedRoles.includes(userRole)) {
    return <UnauthorizedPage />;
  }

  return children;
};

export default ProtectedRoute;
