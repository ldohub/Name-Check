import { RouterProvider, Route } from "./routes/Router";
import { AuthProvider } from "./auth/AuthProvider";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import LandingPage from "./pages/LandingPage";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import AccessDenied from "./pages/AccessDenied";

// Phase 2 Teacher management modules imports
import { TermManagementPage } from "./pages/teacher/TermManagementPage";
import { CourseManagementPage } from "./pages/teacher/CourseManagementPage";
import { CourseDetailPage } from "./pages/teacher/CourseDetailPage";
import { SectionDetailPage } from "./pages/teacher/SectionDetailPage";

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        {/* Public Landing Area with Google Login entry */}
        <Route path="/" element={<LandingPage />} />

        {/* Secured Teacher Area Gate */}
        <Route
          path="/teacher"
          element={
            <ProtectedRoute
              element={<TeacherDashboard />}
              allowedRoles={["teacher"]}
            />
          }
        />

        {/* SECURED ACADEMIC SYSTEMS PORT MODULES */}
        <Route
          path="/teacher/terms"
          element={
            <ProtectedRoute
              element={<TermManagementPage />}
              allowedRoles={["teacher"]}
            />
          }
        />

        <Route
          path="/teacher/courses"
          element={
            <ProtectedRoute
              element={<CourseManagementPage />}
              allowedRoles={["teacher"]}
            />
          }
        />

        <Route
          path="/teacher/courses/:courseId"
          element={
            <ProtectedRoute
              element={<CourseDetailPage />}
              allowedRoles={["teacher"]}
            />
          }
        />

        <Route
          path="/teacher/courses/:courseId/sections/:sectionId"
          element={
            <ProtectedRoute
              element={<SectionDetailPage />}
              allowedRoles={["teacher"]}
            />
          }
        />

        {/* Secured Student Area Gate */}
        <Route
          path="/student"
          element={
            <ProtectedRoute
              element={<StudentDashboard />}
              allowedRoles={["student"]}
            />
          }
        />

        {/* Restricted Domain Security Warning Block */}
        <Route
          path="/access-denied"
          element={
            <ProtectedRoute
              element={<AccessDenied />}
              allowedRoles={["blocked"]}
            />
          }
        />
      </AuthProvider>
    </RouterProvider>
  );
}

