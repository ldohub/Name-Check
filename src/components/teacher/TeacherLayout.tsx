import React, { useState } from "react";
import { useAuth } from "../../auth/AuthProvider";
import { useRouter } from "../../routes/Router";
import {
  LogOut,
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  Menu,
  X,
  User,
  GraduationCap
} from "lucide-react";

interface TeacherLayoutProps {
  children: React.ReactNode;
  activeMenu: "dashboard" | "terms" | "courses";
  title: string;
}

export const TeacherLayout: React.FC<TeacherLayoutProps> = ({ children, activeMenu, title }) => {
  const { userProfile, logout } = useAuth();
  const { navigate } = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const menuItems = [
    {
      id: "dashboard",
      label: "แดชบอร์ดผู้สอน",
      path: "/teacher",
      icon: LayoutDashboard,
    },
    {
      id: "terms",
      label: "ปีการศึกษา / ภาคเรียน",
      path: "/teacher/terms",
      icon: CalendarDays,
    },
    {
      id: "courses",
      label: "รายวิชาทั้งหมด",
      path: "/teacher/courses",
      icon: BookOpen,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex md:w-64 bg-slate-900 text-white flex-col justify-between p-4 flex-shrink-0">
        <div className="space-y-8">
          {/* Logo Brand Header */}
          <div className="flex items-center space-x-3 px-2 py-3 border-b border-slate-800">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-bold text-sm tracking-tight">QR Attendance</h2>
              <span className="text-[10px] text-slate-400 font-mono tracking-wider">TEACHER SYSTEM</span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.path)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-150 text-sm font-semibold cursor-pointer ${
                    isActive
                      ? "bg-blue-600 text-white shadow"
                      : "text-slate-400 hover:text-white hover:bg-slate-800"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile Block */}
        <div className="border-t border-slate-800 pt-4 space-y-3">
          <div className="flex items-center space-x-3 px-2">
            {userProfile?.photoURL ? (
              <img
                src={userProfile.photoURL}
                alt={userProfile.displayName}
                className="w-10 h-10 rounded-full border border-slate-700 object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center font-bold">
                {userProfile?.displayName.charAt(0) || "T"}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-200 truncate">
                {userProfile?.displayName}
              </p>
              <p className="text-[10px] text-slate-500 truncate font-mono">
                {userProfile?.email}
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/20 transition-all font-semibold cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Main content layer */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header navbar */}
        <header className="bg-white border-b border-slate-200 h-16 px-6 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center space-x-3 md:space-x-0">
            {/* Mobile Hamburger toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            
            <h2 className="font-sans font-bold text-slate-800 text-base md:text-lg">
              {title}
            </h2>
          </div>

          {/* User profile identifier block for outer styling */}
          <div className="flex items-center space-x-3">
            <span className="text-xs font-mono font-medium text-slate-500 hidden sm:inline">
              {userProfile?.email}
            </span>
            <span className="text-[10px] font-bold font-sans bg-blue-50 text-blue-700 py-1 px-2.5 rounded-full border border-blue-100">
              อาจารย์ผู้สอน
            </span>
          </div>
        </header>

        {/* Mobile Navigation Dropdown Drawers */}
        {isMobileMenuOpen && (
          <div className="md:hidden bg-slate-900 text-white p-4 space-y-4 border-b border-slate-800 animate-slideDown">
            <nav className="space-y-1">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      navigate(item.path);
                    }}
                    className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                      isActive ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-800 pt-3 flex items-center justify-between">
              <span className="text-xs text-slate-400 truncate max-w-[200px]">
                {userProfile?.displayName}
              </span>
              <button
                onClick={logout}
                className="flex items-center space-x-1.5 text-xs text-rose-400 font-semibold cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </div>
        )}

        {/* Frame body placeholder */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto space-y-6">
            {children}
          </div>
        </main>

        <footer className="py-4 text-center border-t border-slate-205/60 bg-white">
          <p className="font-mono text-[9px] text-slate-400 tracking-wider">
            BANGKOK UNIVERSITY QR ATTENDANCE SYSTEM · ACADEMIC MODULE
          </p>
        </footer>
      </div>
    </div>
  );
};
