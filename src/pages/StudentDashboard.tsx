import React, { useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import {
  LogOut,
  BookOpen,
  History,
  Award,
  ChevronRight,
  Info,
  Scan,
  User,
  ExternalLink
} from "lucide-react";

export const StudentDashboard: React.FC = () => {
  const { userProfile, logout } = useAuth();
  const [showDemoAlert, setShowDemoAlert] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between" id="student-dashboard">
      {/* Top Banner Accent */}
      <div className="h-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 w-full" />

      <div className="flex-1">
        {/* Navigation / Header */}
        <header className="bg-white border-b border-slate-200 py-4 px-6 sticky top-0 z-10 shadow-xs">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="h-9 w-9 bg-emerald-600 rounded-xl flex items-center justify-center text-white font-bold text-lg">
                S
              </div>
              <div>
                <h1 className="font-sans font-bold text-slate-900 text-sm md:text-base leading-tight">
                  ระบบเช็คชื่อด้วย Dynamic QR Code
                </h1>
                <span className="font-mono text-[10px] text-emerald-600 font-semibold tracking-wider uppercase">
                  สำหรับนักศึกษา
                </span>
              </div>
            </div>

            {/* Logout anchor block */}
            <button
              id="student-logout-btn"
              onClick={logout}
              className="flex items-center space-x-2 text-slate-500 hover:text-rose-600 font-sans font-medium text-xs md:text-sm transition-colors py-2 px-3 rounded-lg hover:bg-rose-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">ออกจากระบบ</span>
            </button>
          </div>
        </header>

        {/* Dashboard Frame Content */}
        <main className="max-w-5xl mx-auto px-4 py-8 md:py-12 space-y-8">
          {/* Section 1: Student Identity Profile Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden shadow-xs">
            <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
              <User className="h-32 w-32" />
            </div>

            <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-4 z-2">
              {userProfile?.photoURL ? (
                <img
                  src={userProfile.photoURL}
                  alt={userProfile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full ring-4 ring-emerald-50 border border-emerald-200 object-cover"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 font-sans font-bold text-2xl flex items-center justify-center">
                  {userProfile?.displayName?.charAt(0) || "S"}
                </div>
              )}
              
              <div>
                <p className="text-xs font-mono font-bold tracking-widest text-emerald-500 uppercase">
                  นักศึกษามหาวิทยาลัยกรุงเทพ (BUMail)
                </p>
                <h2 className="font-sans font-bold text-slate-900 text-xl mt-1">
                  {userProfile?.displayName}
                </h2>
                <div className="flex items-center justify-center sm:justify-start space-x-1.5 mt-1 text-slate-500">
                  <span className="text-xs font-mono font-medium">{userProfile?.email}</span>
                  <span className="w-1 h-1 rounded-full bg-slate-300" />
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded border border-emerald-100 uppercase">
                    {userProfile?.role}
                  </span>
                </div>
              </div>
            </div>

            {/* Direct QR Scanner Trigger (Simulated) */}
            <button
              id="student-scan-qr-btn"
              onClick={() => setShowDemoAlert(true)}
              className="w-full sm:w-auto flex items-center justify-center space-x-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-sans font-semibold text-xs py-3 px-5 rounded-xl shadow-sm transition-all duration-150 active:scale-95 cursor-pointer"
            >
              <Scan className="h-4 w-4" />
              <span>สแกน QR Code / เปิดลิงก์เช็คชื่อ</span>
            </button>
          </div>

          {/* Quick Informational Toast Alert for simulation */}
          {showDemoAlert && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start space-x-3 text-amber-800 text-xs md:text-sm animate-fadeIn shadow-xs">
              <Info className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-sans font-bold">ฟังก์ชันกล้องสแกน QR ยังไม่เปิดใช้งาน</p>
                <p className="font-sans text-[11px] mt-0.5 text-amber-700/90 leading-relaxed">
                  บริการกล้องสแกนและถอดรหัส Dynamic QR Code จะพร้อมระดมทดสอบเต็มประสิทธิภาพหลังสถาปนาแผนจัดเก็บรายชื่นชั้นเรียนเสร็จสิ้น ในเฟสพัฒนาแรกนี้กรุณาติดตามอัปเดตจากผู้บรรยายวิชาเรียน
                </p>
              </div>
              <button
                onClick={() => setShowDemoAlert(false)}
                className="font-sans text-xs font-bold text-amber-900 hover:text-amber-950 underline px-1.5 py-0.5 hover:bg-amber-100 rounded-md cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          )}

          {/* Section 2: Core Attendance statistics summary */}
          <div className="space-y-4">
            <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase">
              ข้อมูลสรุปเวลาเรียนและประวัติกิจกรรม
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1: Registered Courses */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 flex items-center justify-between shadow-xs hover:shadow transition-shadow">
                <div className="space-y-1">
                  <span className="text-xs font-sans font-semibold text-slate-400">
                    รายวิชาที่ลงทะเบียน
                  </span>
                  <p className="text-3xl font-mono font-bold text-slate-950">
                    0
                  </p>
                  <p className="text-[10px] text-slate-400 font-sans leading-none pt-1">
                    รายวิชาทั้งหมดที่เชื่อมกับกลุ่มเรียน
                  </p>
                </div>
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                  <BookOpen className="h-6 w-6" />
                </div>
              </div>

              {/* Card 2: Attendance History */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 flex items-center justify-between shadow-xs hover:shadow transition-shadow">
                <div className="space-y-1">
                  <span className="text-xs font-sans font-semibold text-slate-400">
                    ประวัติการเข้าเรียน
                  </span>
                  <p className="text-3xl font-mono font-bold text-slate-950">
                    0
                  </p>
                  <p className="text-[10px] text-slate-400 font-sans leading-none pt-1">
                    จำนวนครั้งเข้ารหัสสัมมนาและเซคชันเสร็จสิ้น
                  </p>
                </div>
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                  <History className="h-6 w-6" />
                </div>
              </div>

              {/* Card 3: Grade / score summary */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 flex items-center justify-between shadow-xs hover:shadow transition-shadow">
                <div className="space-y-1">
                  <span className="text-xs font-sans font-semibold text-slate-400">
                    คะแนนเข้าเรียนโดยรวม
                  </span>
                  <p className="text-3xl font-mono font-bold text-slate-950">
                    0%
                  </p>
                  <p className="text-[10px] text-slate-400 font-sans leading-none pt-1">
                    สัดส่วนเข้าเรียนสูงสุดประเมินผลผ่านเกณฑ์
                  </p>
                </div>
                <div className="p-3 bg-teal-50 text-teal-600 rounded-xl">
                  <Award className="h-6 w-6" />
                </div>
              </div>
            </div>
          </div>

          {/* Guidelines info card */}
          <div className="bg-slate-100 rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5 text-slate-600">
              <span className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse" />
              <p className="font-sans text-xs font-medium">
                คำชี้แจง: ทุกครั้งที่ขึ้นห้องสัมมนา ให้สแกน QR Code ที่ฉายหน้าห้องเพื่อลงสิทธิบันทึกประวัติการเข้าเรียนแบบเรียลไทม์
              </p>
            </div>
            <button
              onClick={() => setShowDemoAlert(true)}
              className="flex items-center space-x-1 font-sans text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <span>คู่มือการใช้งาน</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="py-6 text-center border-t border-slate-200 bg-white">
        <p className="font-mono text-[10px] text-slate-400 tracking-wide uppercase">
          © {new Date().getFullYear()} Bangkok University · Student Console V1.0.0
        </p>
      </footer>
    </div>
  );
};

export default StudentDashboard;
