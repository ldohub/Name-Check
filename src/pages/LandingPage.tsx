import React, { useEffect } from "react";
import { useAuth } from "../auth/AuthProvider";
import { useRouter } from "../routes/Router";
import { LogIn, Compass, ShieldAlert, CheckCircle2, UserCheck, QrCode } from "lucide-react";

export const LandingPage: React.FC = () => {
  const { userProfile, loginWithGoogle, loading, error, clearError } = useAuth();
  const { navigate } = useRouter();

  useEffect(() => {
    // If user is already authenticated and has a role, automatically route them
    if (userProfile && !loading) {
      if (userProfile.role === "teacher") {
        navigate("/teacher");
      } else if (userProfile.role === "student") {
        navigate("/student");
      } else if (userProfile.role === "blocked") {
        navigate("/access-denied");
      }
    }
  }, [userProfile, loading, navigate]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between" id="landing-page">
      {/* Decorative Top Accent Line */}
      <div className="h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 w-full" />

      {/* Main Container */}
      <main className="flex-1 flex flex-col justify-center items-center px-4 py-12 max-w-lg mx-auto w-full">
        {/* Logo Icon and Visual Header */}
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="p-4 bg-blue-100 rounded-2xl text-blue-600 mb-4 shadow-sm">
            <QrCode className="h-10 w-10 animate-pulse" />
          </div>
          <span className="text-xs font-mono font-bold tracking-wider text-blue-600 uppercase bg-blue-100/60 px-2.5 py-1 rounded-full mb-3">
            BU QR Attendance System
          </span>
          <h1 className="text-2xl md:text-3xl font-sans font-bold tracking-tight text-slate-900 mt-1 leading-snug">
            ระบบเช็คชื่อนักศึกษาด้วย Dynamic QR Code
          </h1>
          <p className="text-slate-500 font-sans text-sm md:text-base mt-2 max-w-md">
            ตรวจสอบการเข้าห้องเรียนของอาจารย์และนักศึกษาอย่างปลอดภัย รวดเร็ว และแม่นยำ
          </p>
        </div>

        {/* Content Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 w-full space-y-6">
          {/* Error Banner if login fails */}
          {error && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-rose-700 text-sm flex items-start space-x-3">
              <ShieldAlert className="h-5 w-5 text-rose-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-sans font-semibold">เกิดข้อผิดพลาดในการเข้าสู่ระบบ</p>
                <p className="font-sans text-xs mt-1 text-rose-600/90 leading-relaxed">{error}</p>
                <button
                  onClick={clearError}
                  className="font-sans text-xs font-bold underline mt-2 hover:text-rose-900 transition-colors cursor-pointer block"
                >
                  ตกลง, ลองอีกครั้ง
                </button>
              </div>
            </div>
          )}

          {/* Guidelines Section */}
          <div className="space-y-4">
            <h2 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase">
              เป้าหมายและสิทธิ์การเข้าใช้งานบทบาท
            </h2>

            <div className="space-y-3">
              {/* Teacher Guidance Item */}
              <div className="flex items-start space-x-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-mono text-xs font-bold">
                  T
                </span>
                <div>
                  <h3 className="font-sans font-semibold text-slate-800 text-xs">
                    สิทธิ์สำหรับอาจารย์ผู้สอน (@bu.ac.th)
                  </h3>
                  <p className="font-sans text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    จัดการปีการศึกษา รายวิชา เปิด-ปิดเซสชันและสร้าง Dynamic QR Code เช็คชื่อผู้เรียน
                  </p>
                </div>
              </div>

              {/* Student Guidance Item */}
              <div className="flex items-start space-x-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-mono text-xs font-bold">
                  S
                </span>
                <div>
                  <h3 className="font-sans font-semibold text-slate-800 text-xs">
                    สิทธิ์สำหรับนักศึกษา (@bumail.net)
                  </h3>
                  <p className="font-sans text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    สแกนเช็คชื่อเข้าชั้นเรียนได้อย่างปลอดภัย พร้อมทั้งสามารถดูประวัติการเข้าเรียนและคะแนน
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Trigger Buttons */}
          <div className="pt-2">
            <button
              id="google-login-button"
              onClick={loginWithGoogle}
              disabled={loading}
              className="w-full flex items-center justify-center space-x-3 py-3.5 px-4 rounded-xl font-sans font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed shadow transition-all duration-150 active:scale-[0.98] cursor-pointer"
            >
              {loading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <>
                  <LogIn className="h-5 w-5" />
                  <span>เข้าสู่ระบบด้วย Google Account</span>
                </>
              )}
            </button>

            <p className="text-[11px] text-center text-slate-400 mt-4 leading-relaxed max-w-xs mx-auto">
              ระบบนี้รองรับเฉพาะแอคเคาท์ Google ภายในองค์กรของมหาวิทยาลัยกรุงเทพเท่านั้น
            </p>
          </div>
        </div>
      </main>

      {/* Footer Branding info */}
      <footer className="py-6 text-center border-t border-slate-200 bg-white">
        <p className="font-mono text-[10px] text-slate-400 tracking-wide uppercase">
          © {new Date().getFullYear()} Bangkok University · Computer Science and Information Technology
        </p>
      </footer>
    </div>
  );
};

export default LandingPage;
