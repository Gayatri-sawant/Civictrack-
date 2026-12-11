import React from 'react';
import { Navigate } from 'react-router-dom';
import { getDefaultRouteForUser, useAuth } from '../context/AuthContext';

export default function ProtectedRoute({
  children,
  allowedRoles,
  allowedDesignations,
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium">Loading CivicTrack...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDefaultRouteForUser(user)} replace />;
  }

  if (
    allowedDesignations &&
    !allowedDesignations.includes(user.staff_designation)
  ) {
    return <Navigate to={getDefaultRouteForUser(user)} replace />;
  }

  return children;
}
