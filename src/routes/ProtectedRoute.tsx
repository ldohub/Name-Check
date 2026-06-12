import React, { useEffect } from "react";
import { useAuth } from "../auth/AuthProvider";
import { useRouter } from "./Router";
import { UserRole } from "../types";

export const ProtectedRoute: React.FC<{
  element: React.ReactNode;
  allowedRoles: UserRole[];
}> = ({ element, allowedRoles }) => {
  const { user, userProfile, loading } = useAuth();
  const { navigate } = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      // Redirection for unauthorized viewers
      navigate("/");
      return;
    }

    if (userProfile) {
      const isAllowed = allowedRoles.includes(userProfile.role);
      if (!isAllowed) {
        // Enforce route protection by redirecting users to their role-specific pages
        if (userProfile.role === "teacher") {
          navigate("/teacher");
        } else if (userProfile.role === "student") {
          navigate("/student");
        } else if (userProfile.role === "blocked") {
          navigate("/access-denied");
        } else {
          navigate("/");
        }
      }
    }
  }, [user, userProfile, loading, navigate, allowedRoles]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 text-slate-700 p-4">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-blue-600"></div>
          <div className="text-center">
            <h3 className="font-sans font-semibold text-slate-800 text-lg">
              ระบบเช็คชื่อ QR Code
            </h3>
            <p className="font-sans text-xs text-slate-500 mt-1 font-mono">
              กำลังเชื่อมต่อฐานข้อมูล...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!user || !userProfile) {
    return null; // Will trigger the redirect from the useEffect block above
  }

  const isAllowed = allowedRoles.includes(userProfile.role);
  if (!isAllowed) {
    return null; // Will trigger the role-based redirect from the useEffect block above
  }

  return <>{element}</>;
};
export default ProtectedRoute;
