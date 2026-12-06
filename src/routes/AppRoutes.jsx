import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import WelcomePage from '../pages/WelcomePage';
import PlaceholderModulePage from '../pages/PlaceholderModulePage';
import UnauthorizedPage from '../pages/UnauthorizedPage';
import AnganwadiDashboard from '../pages/AnganwadiDashboard';
import ChildRegistryPage from '../pages/ChildRegistryPage';
import ChildRegistrationPage from '../pages/ChildRegistrationPage';
import ChildProfilePage from '../pages/ChildProfilePage';
import GrowthMeasurementPage from '../pages/GrowthMeasurementPage';
import SupervisorDashboard from '../pages/SupervisorDashboard';
import UnifiedOfflineDraftsPage from '../pages/UnifiedOfflineDraftsPage';
import MainLayout from '../components/layout/MainLayout';
import PublicLayout from '../components/layout/PublicLayout';
import ProtectedRoute from './ProtectedRoute';
import { ROLES, ROLE_LABELS } from '../constants/roles';
import { useAuthStore } from '../store/useAuthStore';

const ALL_ROLES = [
  ROLES.ANGANWADI_WORKER,
  ROLES.SCHOOL_STAFF,
  ROLES.HEALTHCARE_PROFESSIONAL,
  ROLES.PARENT,
  ROLES.SUPERVISOR,
];

export const AppRoutes = () => {
  const { isAuthenticated, userRole } = useAuthStore();

  return (
    <Routes>
      {/* 1. Public Authentication Route */}
      <Route
        path="/login"
        element={
          isAuthenticated ? <Navigate to="/overview" replace /> : <LoginPage />
        }
      />
      <Route
        path="/register"
        element={
          isAuthenticated ? <Navigate to="/overview" replace /> : <RegisterPage />
        }
      />

      {/* 2. Platform Public Marketing & Demonstration Website */}
      <Route
        path="/"
        element={
          <PublicLayout>
            <LandingPage />
          </PublicLayout>
        }
      />

      {/* Legacy Design System Showcase */}
      <Route
        path="/welcome"
        element={
          <PublicLayout>
            <WelcomePage />
          </PublicLayout>
        }
      />

      {/* 3. Dashboard Overview (Anganwadi Dashboard for Anganwadi Worker, Supervisor Dashboard for Supervisor) */}
      <Route
        path="/overview"
        element={
          <ProtectedRoute allowedRoles={ALL_ROLES}>
            <MainLayout>
              {userRole === ROLES.ANGANWADI_WORKER ? (
                <AnganwadiDashboard />
              ) : userRole === ROLES.SUPERVISOR ? (
                <SupervisorDashboard />
              ) : (
                <PlaceholderModulePage
                  title={`${userRole ? ROLE_LABELS[userRole] : 'Role'} Dashboard Overview`}
                  moduleCode="DASHBOARD_OVERVIEW"
                  allowedRoles={ALL_ROLES}
                />
              )}
            </MainLayout>
          </ProtectedRoute>
        }
      />

      {/* =================================================================== */}
      {/* 4. Role-Specific Protected Modules                                  */}
      {/* =================================================================== */}

      {/* Anganwadi Worker Specific Modules */}
      <Route
        path="/children"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ANGANWADI_WORKER]}>
            <MainLayout>
              <ChildRegistryPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/children/register"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ANGANWADI_WORKER]}>
            <MainLayout>
              <ChildRegistrationPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/children/:refId"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ANGANWADI_WORKER, ROLES.SUPERVISOR]}>
            <MainLayout>
              <ChildProfilePage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/growth-entry"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ANGANWADI_WORKER, ROLES.SUPERVISOR]}>
            <MainLayout>
              <GrowthMeasurementPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/measurements"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ANGANWADI_WORKER, ROLES.SUPERVISOR]}>
            <MainLayout>
              <GrowthMeasurementPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/offline-drafts"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ANGANWADI_WORKER, ROLES.SUPERVISOR]}>
            <MainLayout>
              <UnifiedOfflineDraftsPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/nutrition"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ANGANWADI_WORKER]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Nutrition Assessment & Take-Home Ration"
                moduleCode="AWC_NUTRITION_THR"
                allowedRoles={[ROLES.ANGANWADI_WORKER]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/referrals"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ANGANWADI_WORKER]}>
            <MainLayout>
              <PlaceholderModulePage
                title="PHC & NRC Referral Tracking"
                moduleCode="AWC_REFERRALS"
                allowedRoles={[ROLES.ANGANWADI_WORKER]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      {/* School Staff Specific Modules */}
      <Route
        path="/students"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SCHOOL_STAFF]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Student Health Directory"
                moduleCode="SCH_STUDENT_DIR"
                allowedRoles={[ROLES.SCHOOL_STAFF]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/bmi-screening"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SCHOOL_STAFF]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Bulk BMI & Anthropometric Screening"
                moduleCode="SCH_BMI_SCREENING"
                allowedRoles={[ROLES.SCHOOL_STAFF]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/meal-nutrition"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SCHOOL_STAFF]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Mid-Day Meal Dietary Monitoring"
                moduleCode="SCH_MEAL_LOGS"
                allowedRoles={[ROLES.SCHOOL_STAFF]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/health-records"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SCHOOL_STAFF]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Periodic Health Checkup Records"
                moduleCode="SCH_HEALTH_RECORDS"
                allowedRoles={[ROLES.SCHOOL_STAFF]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      {/* Healthcare Professional Specific Modules */}
      <Route
        path="/clinical-triage"
        element={
          <ProtectedRoute allowedRoles={[ROLES.HEALTHCARE_PROFESSIONAL]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Severe Acute Malnutrition (SAM) Triage"
                moduleCode="CLINICAL_SAM_TRIAGE"
                allowedRoles={[ROLES.HEALTHCARE_PROFESSIONAL]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/anemia-lab"
        element={
          <ProtectedRoute allowedRoles={[ROLES.HEALTHCARE_PROFESSIONAL]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Hemoglobin & Anemia Diagnostic Station"
                moduleCode="CLINICAL_ANEMIA_LAB"
                allowedRoles={[ROLES.HEALTHCARE_PROFESSIONAL]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/nrc-admissions"
        element={
          <ProtectedRoute allowedRoles={[ROLES.HEALTHCARE_PROFESSIONAL]}>
            <MainLayout>
              <PlaceholderModulePage
                title="NRC Admissions & Ward Management"
                moduleCode="CLINICAL_NRC_ADMIT"
                allowedRoles={[ROLES.HEALTHCARE_PROFESSIONAL]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/prescriptions"
        element={
          <ProtectedRoute allowedRoles={[ROLES.HEALTHCARE_PROFESSIONAL]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Therapeutic Prescriptions & Supplements"
                moduleCode="CLINICAL_RX"
                allowedRoles={[ROLES.HEALTHCARE_PROFESSIONAL]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      {/* Parent Specific Modules */}
      <Route
        path="/growth-charts"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARENT]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Child WHO Growth Percentile Curves"
                moduleCode="PARENT_GROWTH_CHARTS"
                allowedRoles={[ROLES.PARENT]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/diet-guidance"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARENT]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Personalized Child Diet & Nutrition Guidance"
                moduleCode="PARENT_DIET_GUIDE"
                allowedRoles={[ROLES.PARENT]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/immunization"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARENT]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Vaccination & Supplement Due Dates"
                moduleCode="PARENT_IMMUNIZATION"
                allowedRoles={[ROLES.PARENT]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctor-notes"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARENT]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Doctor Consultations & Anganwadi Remarks"
                moduleCode="PARENT_DOCTOR_NOTES"
                allowedRoles={[ROLES.PARENT]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      {/* Supervisor Specific Modules */}
      <Route
        path="/supervisor"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SUPERVISOR]}>
            <MainLayout>
              <SupervisorDashboard />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/centers-audit"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SUPERVISOR]}>
            <MainLayout>
              <SupervisorDashboard />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/heatmap"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SUPERVISOR]}>
            <MainLayout>
              <PlaceholderModulePage
                title="District GIS Malnutrition & Wasting Heatmap"
                moduleCode="SUP_GIS_HEATMAP"
                allowedRoles={[ROLES.SUPERVISOR]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/poshan-sync"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SUPERVISOR]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Poshan Tracker Central Synchronizer"
                moduleCode="SUP_POSHAN_SYNC"
                allowedRoles={[ROLES.SUPERVISOR]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/logistics"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SUPERVISOR]}>
            <MainLayout>
              <PlaceholderModulePage
                title="Sector Logistics & Anthropometry Tools Stock"
                moduleCode="SUP_LOGISTICS"
                allowedRoles={[ROLES.SUPERVISOR]}
              />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      {/* 5. Access Restricted / Unauthorized Route */}
      <Route
        path="/unauthorized"
        element={
          <MainLayout>
            <UnauthorizedPage />
          </MainLayout>
        }
      />

      {/* 6. Fallback Route */}
      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? '/overview' : '/'} replace />}
      />
    </Routes>
  );
};

export default AppRoutes;
