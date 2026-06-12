import React from "react";
import { useAuth } from "../auth/AuthProvider";
import { ShieldAlert, LogOut, Mail, HelpCircle } from "lucide-react";

export const AccessDenied: React.FC = () => {
  const { userProfile, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between" id="access-denied-page">
      {/* Top Warning Accent Line */}
      <div className="h-1.5 bg-rose-600 w-full" />

      {/* Main Box Container */}
      <main className="flex-1 flex flex-col justify-center items-center px-4 py-12 max-w-md mx-auto w-full">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 text-center space-y-6">
          {/* Animated Warning Emblem */}
          <div className="mx-auto w-12 h-12 bg-rose-50 border border-rose-200 text-rose-600 rounded-2xl flex items-center justify-center">
            <ShieldAlert className="h-6 w-6 animate-bounce" />
          </div>

          <div className="space-y-2">
            <h1 className="font-sans font-bold text-slate-900 text-lg md:text-xl leading-snug">
              บัญชีนี้ไม่ได้รับอนุญาตให้ใช้งานระบบ
            </h1>
            <p className="font-sans text-xs text-rose-500 font-mono font-bold tracking-widest uppercase">
              Access Denied - Unauthorized Domain
            </p>
          </div>

          {/* Current Auth Profile details box */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 text-left space-y-3">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block border-b border-slate-200/60 pb-1.5">
              ข้อมูลบัญชีผู้ใช้ปัจจุบัน
            </span>
            
            <div className="flex items-center space-x-3">
              {userProfile?.photoURL ? (
                <img
                  src={userProfile.photoURL}
                  alt="Authenticated Avatar"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-slate-200"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-sans font-extrabold text-sm">
                  {userProfile?.displayName?.charAt(0) || "U"}
                </div>
              )}
              
              <div className="min-w-0 flex-1">
                <p className="font-sans font-semibold text-xs text-slate-800 truncate">
                  {userProfile?.displayName || "ไม่ได้ตั้งชื่อผู้ใช้งาน"}
                </p>
                <div className="flex items-center space-x-1.5 mt-0.5 text-slate-500 font-mono text-[11px] truncate">
                  <Mail className="h-3.5 w-3.5 text-slate-450" />
                  <span className="truncate">{userProfile?.email}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Instructions Block */}
          <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-4 text-left space-y-2 text-blue-900">
            <div className="flex items-center space-x-2 text-blue-800">
              <HelpCircle className="h-4.5 w-4.5 flex-shrink-0" />
              <h3 className="font-sans font-bold text-xs">
                ข้อชี้แจงสิทธิ์เข้าใช้งานระบบ
              </h3>
            </div>
            
            <p className="font-sans text-[11px] text-blue-700/95 leading-relaxed">
              กรุณาใช้บัญชีอีเมลสถาบัน <strong className="font-sans">@bu.ac.th</strong> สำหรับอาจารย์ผู้สอน หรือบัญชี <strong className="font-sans">@bumail.net</strong> สำหรับการล็อคอินเข้าเช็คชื่อตัวตนของผู้เรียน
            </p>
          </div>

          {/* Logout Trigger button */}
          <div className="pt-2">
            <button
              id="blocked-logout-btn"
              onClick={logout}
              className="w-full flex items-center justify-center space-x-2.5 py-3 px-4 rounded-xl font-sans font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 hover:text-rose-800 border border-rose-200 transition-all duration-150 active:scale-[0.98] cursor-pointer"
            >
              <LogOut className="h-4.5 w-4.5" />
              <span>ลงชื่อออกเพื่อจัดการเปลี่ยนบัญชี</span>
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center border-t border-slate-200 bg-white">
        <p className="font-mono text-[10px] text-slate-400 tracking-wide uppercase">
          © {new Date().getFullYear()} Bangkok University · Admission Security Gate
        </p>
      </footer>
    </div>
  );
};

export default AccessDenied;
