import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import CitizenLayout from './components/CitizenLayout';
import MunicipalLayout from './components/MunicipalLayout';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AssignmentManagementPage from './pages/AssignmentManagementPage';
import CitizenDashboardPage from './pages/CitizenDashboardPage';
import CitizenProfilePage from './pages/CitizenProfilePage';
import DepartmentComplaintsPage from './pages/DepartmentComplaintsPage';
import DepartmentDashboardPage from './pages/DepartmentDashboardPage';
import DepartmentStaffPage from './pages/DepartmentStaffPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import MunicipalAssignedPage from './pages/MunicipalAssignedPage';
import MunicipalHistoryPage from './pages/MunicipalHistoryPage';
import MunicipalManagementPage from './pages/MunicipalManagementPage';
import MunicipalProfilePage from './pages/MunicipalProfilePage';
import NotificationsPage from './pages/NotificationsPage';
import RegisterPage from './pages/RegisterPage';
import StaffDashboardPage from './pages/StaffDashboardPage';
import SubmitComplaintPage from './pages/SubmitComplaintPage';
import TrackComplaintPage from './pages/TrackComplaintPage';
import VerifyOtpPage from './pages/VerifyOtpPage';

function PendingDesignationPage() {
  return (
    <div className="max-w-lg mx-auto mt-16 bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Designation Pending</h1>
      <p className="text-sm text-slate-600">
        Your municipal staff account is approved, but an administrator has not assigned your staff designation (Department Head or Staff Member) yet.
      </p>
    </div>
  );
}

const FULLSCREEN_ROUTES = ['/', '/login', '/register', '/verify-otp'];

function AppShell() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const isFullscreenRoute = FULLSCREEN_ROUTES.includes(pathname);
  const useCitizenShell = Boolean(user && !isFullscreenRoute && user.role === 'CITIZEN');
  const useMunicipalShell = Boolean(
    user &&
      !isFullscreenRoute &&
      user.role === 'MUNICIPAL_STAFF' &&
      ['DEPARTMENT_HEAD', 'STAFF_MEMBER'].includes(user.staff_designation)
  );

  const routeTree = (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-otp" element={<VerifyOtpPage />} />

      <Route
        path="/citizen"
        element={
          <ProtectedRoute allowedRoles={['CITIZEN']}>
            <CitizenDashboardPage view="dashboard" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/citizen/complaints"
        element={
          <ProtectedRoute allowedRoles={['CITIZEN']}>
            <CitizenDashboardPage view="complaints" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/citizen/track"
        element={
          <ProtectedRoute allowedRoles={['CITIZEN']}>
            <CitizenDashboardPage view="track" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/citizen/submit"
        element={
          <ProtectedRoute allowedRoles={['CITIZEN']}>
            <SubmitComplaintPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/citizen/profile"
        element={
          <ProtectedRoute allowedRoles={['CITIZEN']}>
            <CitizenProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/complaints/:complaintId/track"
        element={
          <ProtectedRoute>
            <TrackComplaintPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/department"
        element={
          <ProtectedRoute
            allowedRoles={['MUNICIPAL_STAFF']}
            allowedDesignations={['DEPARTMENT_HEAD']}
          >
            <DepartmentDashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/department/complaints"
        element={
          <ProtectedRoute
            allowedRoles={['MUNICIPAL_STAFF']}
            allowedDesignations={['DEPARTMENT_HEAD']}
          >
            <DepartmentComplaintsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/department/assignments"
        element={
          <ProtectedRoute
            allowedRoles={['MUNICIPAL_STAFF']}
            allowedDesignations={['DEPARTMENT_HEAD']}
          >
            <AssignmentManagementPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/department/staff"
        element={
          <ProtectedRoute
            allowedRoles={['MUNICIPAL_STAFF']}
            allowedDesignations={['DEPARTMENT_HEAD']}
          >
            <DepartmentStaffPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/staff"
        element={
          <ProtectedRoute
            allowedRoles={['MUNICIPAL_STAFF']}
            allowedDesignations={['STAFF_MEMBER']}
          >
            <StaffDashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/municipal/assigned"
        element={
          <ProtectedRoute
            allowedRoles={['MUNICIPAL_STAFF']}
            allowedDesignations={['DEPARTMENT_HEAD', 'STAFF_MEMBER']}
          >
            <MunicipalAssignedPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/municipal/manage"
        element={
          <ProtectedRoute
            allowedRoles={['MUNICIPAL_STAFF']}
            allowedDesignations={['DEPARTMENT_HEAD', 'STAFF_MEMBER']}
          >
            <MunicipalManagementPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/municipal/history"
        element={
          <ProtectedRoute
            allowedRoles={['MUNICIPAL_STAFF']}
            allowedDesignations={['DEPARTMENT_HEAD', 'STAFF_MEMBER']}
          >
            <MunicipalHistoryPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/municipal/profile"
        element={
          <ProtectedRoute
            allowedRoles={['MUNICIPAL_STAFF']}
            allowedDesignations={['DEPARTMENT_HEAD', 'STAFF_MEMBER']}
          >
            <MunicipalProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/pending-designation"
        element={
          <ProtectedRoute allowedRoles={['MUNICIPAL_STAFF']}>
            <PendingDesignationPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );

  if (useCitizenShell) {
    return <CitizenLayout>{routeTree}</CitizenLayout>;
  }

  if (useMunicipalShell) {
    return <MunicipalLayout>{routeTree}</MunicipalLayout>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-auth-surface">
      {user && !isFullscreenRoute && <Navbar />}
      <main className="flex-1">{routeTree}</main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
