import React, { useState, useEffect } from "react";
import { useAuth } from "../auth/AuthProvider";
import { useRouter } from "../routes/Router";
import {
  LogOut,
  FolderOpen,
  Layers,
  Activity,
  ChevronRight,
  Sparkles,
  Info,
  Sliders,
  GraduationCap,
  CalendarDays,
  BookOpen,
  ArrowRight
} from "lucide-react";
import {
  collection,
  query,
  where,
  onSnapshot,
  getDocs
} from "firebase/firestore";
import { db } from "../firebase";

interface CourseItem {
  id: string;
  courseCode: string;
  courseName: string;
  termLabel: string;
}

export const TeacherDashboard: React.FC = () => {
  const { user, userProfile, logout } = useAuth();
  const { navigate } = useRouter();

  const [totalCourses, setTotalCourses] = useState<number>(0);
  const [totalSections, setTotalSections] = useState<number>(0);
  const [activeSessionsCount, setActiveSessionsCount] = useState<number>(0);
  const [activeTermLabel, setActiveTermLabel] = useState<string>("ยังไม่ได้ระบุ");
  const [recentCourses, setRecentCourses] = useState<CourseItem[]>([]);
  const [loadingMetrics, setLoadingMetrics] = useState<boolean>(true);

  // Protected Gate
  useEffect(() => {
    if (!user) {
      navigate("/");
      return;
    }
  }, [user, navigate]);

  // Fetch metrics dynamically from Firestore
  useEffect(() => {
    if (!user) return;

    // 1. Get active term for the teacher
    const termQuery = query(
      collection(db, "academicTerms"),
      where("ownerUid", "==", user.uid),
      where("isActive", "==", true)
    );

    const unsubTerm = onSnapshot(termQuery, (snap) => {
      if (!snap.empty) {
        const activeTermData = snap.docs[0].data();
        setActiveTermLabel(activeTermData.label || "ยังไม่ได้กำหนด");
      } else {
        setActiveTermLabel("ยังไม่มีภาคเรียน Active");
      }
    });

    // 2. Clear real-time query on courses created by teacher
    const courseQuery = query(
      collection(db, "courses"),
      where("ownerUid", "==", user.uid)
    );

    const unsubCourses = onSnapshot(courseQuery, async (snap) => {
      const coursesList: CourseItem[] = [];
      snap.forEach((docRef) => {
        const data = docRef.data();
        coursesList.push({
          id: docRef.id,
          courseCode: data.courseCode,
          courseName: data.courseName,
          termLabel: data.termLabel,
        });
      });

      setTotalCourses(coursesList.length);
      setRecentCourses(coursesList.slice(0, 5)); // show up to 5 courses on dashboard

      // Calculate sections across all user courses
      let secCounter = 0;
      try {
        for (const courseItem of coursesList) {
          const subSecSnap = await getDocs(
            collection(db, "courses", courseItem.id, "sections")
          );
          secCounter += subSecSnap.size;
        }
      } catch (err) {
        console.error("Sections metric loading failed: ", err);
      }

      setTotalSections(secCounter);
      setLoadingMetrics(false);
    }, (error) => {
      console.error("Courses loading failed: ", error);
      setLoadingMetrics(false);
    });

    // Safe lookup for active sessions collection if defined eventually
    const loadSessions = async () => {
      try {
        const sesSnap = await getDocs(
          query(collection(db, "sessions"), where("ownerUid", "==", user.uid), where("isActive", "==", true))
        );
        setActiveSessionsCount(sesSnap.size);
      } catch (err) {
        // sessions collection does not exist yet relative to spark parameters
        setActiveSessionsCount(0);
      }
    };
    loadSessions();

    return () => {
      unsubTerm();
      unsubCourses();
    };
  }, [user]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between" id="teacher-dashboard">
      {/* Top Banner Accent */}
      <div className="h-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 w-full" />

      <div className="flex-1">
        {/* Navigation / Header */}
        <header className="bg-white border-b border-slate-200 py-4 px-6 sticky top-0 z-10 shadow-xs">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="h-9 w-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-lg">
                T
              </div>
              <div>
                <h1 className="font-sans font-bold text-slate-900 text-sm md:text-base leading-tight">
                  ระบบเช็คชื่อด้วย Dynamic QR Code
                </h1>
                <span className="font-mono text-[10px] text-indigo-600 font-semibold tracking-wider uppercase">
                  สำหรับอาจารย์ผู้สอน
                </span>
              </div>
            </div>

            {/* Logout anchor block */}
            <button
              id="teacher-logout-btn"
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
          {/* Section 1: Teacher Identity Profile Banner */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden shadow-xs">
            <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
              <GraduationCap className="h-32 w-32" />
            </div>

            <div className="flex flex-col md:flex-row items-center text-center md:text-left gap-4 z-2">
              {userProfile?.photoURL ? (
                <img
                  src={userProfile.photoURL}
                  alt={userProfile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full ring-4 ring-indigo-50 border border-indigo-200 object-cover"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-indigo-100 border border-indigo-200 text-indigo-700 font-sans font-bold text-2xl flex items-center justify-center">
                  {userProfile?.displayName?.charAt(0) || "T"}
                </div>
              )}
              
              <div>
                <p className="text-xs font-mono font-bold tracking-widest text-indigo-500 uppercase">
                  ยินดีต้อนรับอาจารย์ มหาวิทยาลัยกรุงเทพ
                </p>
                <h2 className="font-sans font-bold text-slate-900 text-xl mt-1">
                  {userProfile?.displayName}
                </h2>
                <div className="flex items-center justify-center md:justify-start space-x-1.5 mt-1 text-slate-500">
                  <span className="text-xs font-mono font-medium">{userProfile?.email}</span>
                  <span className="w-1 h-1 rounded-full bg-slate-300" />
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded border border-indigo-100 uppercase">
                    บทบาท: {userProfile?.role}
                  </span>
                </div>
              </div>
            </div>

            {/* Link to Term System directly */}
            <button
              id="teacher-manage-subject-btn"
              onClick={() => navigate("/teacher/terms")}
              className="w-full md:w-auto flex items-center justify-center space-x-2.5 bg-slate-900 hover:bg-slate-800 text-white font-sans font-semibold text-xs py-3 px-5 rounded-xl shadow-sm transition-all duration-150 active:scale-95 cursor-pointer"
            >
              <Sliders className="h-4 w-4" />
              <span>จัดการปีการศึกษาและรายวิชา</span>
            </button>
          </div>

          {/* Active term display line banner */}
          <div className="p-4 bg-blue-50 border border-blue-150 rounded-xl flex items-center justify-between">
            <div className="flex items-center space-x-2.5 text-blue-700">
              <CalendarDays className="h-4.5 w-4.5 text-blue-600" />
              <span className="text-xs font-semibold">ภาคเรียนการศึกษาหลักปัจุบัน:</span>
              <span className="text-xs font-bold font-mono text-blue-900 bg-white border border-blue-200 px-2.5 py-0.5 rounded-full">
                {activeTermLabel}
              </span>
            </div>
            <button
              onClick={() => navigate("/teacher/terms")}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1 cursor-pointer"
            >
              <span>ตั้งค่าภาคเรียน</span>
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          {/* Section 2: Core Academic Summary Counters with dynamic values */}
          <div className="space-y-4">
            <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase">
              ข้อมูลสรุปสารสนเทศทางวิชาการ (ข้อมูลจริงในระบบ)
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1: Total Courses */}
              <div
                onClick={() => navigate("/teacher/courses")}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center justify-between shadow-xs hover:shadow transition-all cursor-pointer hover:-translate-y-0.5"
              >
                <div className="space-y-1">
                  <span className="text-xs font-sans font-semibold text-slate-400">
                    รายวิชาทั้งหมด
                  </span>
                  <p className="text-3xl font-mono font-bold text-slate-950">
                    {loadingMetrics ? "..." : totalCourses}
                  </p>
                  <p className="text-[10px] text-slate-400 font-sans leading-none pt-1">
                    รายวิชาสะสมที่อาจารย์เป็นผู้สร้าง
                  </p>
                </div>
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                  <FolderOpen className="h-6 w-6" />
                </div>
              </div>

              {/* Card 2: Total Sections */}
              <div
                onClick={() => navigate("/teacher/courses")}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center justify-between shadow-xs hover:shadow transition-all cursor-pointer hover:-translate-y-0.5"
              >
                <div className="space-y-1">
                  <span className="text-xs font-sans font-semibold text-slate-400">
                    Section ทั้งหมด
                  </span>
                  <p className="text-3xl font-mono font-bold text-slate-950">
                    {loadingMetrics ? "..." : totalSections}
                  </p>
                  <p className="text-[10px] text-slate-400 font-sans leading-none pt-1">
                    กลุ่มเรียนย่อยภายใต้รายวิชาสะสม
                  </p>
                </div>
                <div className="p-3 bg-violet-50 text-violet-600 rounded-xl">
                  <Layers className="h-6 w-6" />
                </div>
              </div>

              {/* Card 3: Active Sessions */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center justify-between shadow-xs">
                <div className="space-y-1">
                  <span className="text-xs font-sans font-semibold text-slate-400">
                    Session ที่เปิดอยู่
                  </span>
                  <p className="text-3xl font-mono font-bold text-slate-950">
                    {activeSessionsCount}
                  </p>
                  <span className="inline-flex items-center space-x-1 text-[10px] bg-red-50 text-red-700 font-bold px-1.5 py-0.5 rounded-full mt-1 border border-red-100">
                    <span className="w-1.5 h-1.5 bg-red-650 rounded-full animate-ping mr-0.5" />
                    <span>Real-time Active</span>
                  </span>
                </div>
                <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
                  <Activity className="h-6 w-6" />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Recent courses list */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase">
                รายวิชาล่าสุดที่จัดการ
              </h3>
              <button
                onClick={() => navigate("/teacher/courses")}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center space-x-1 cursor-pointer"
              >
                <span>ดูทั้งหมด</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {loadingMetrics ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
                กำลังอ่านข้อมูลรายวิชา...
              </div>
            ) : recentCourses.length === 0 ? (
              <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center space-y-3">
                <div className="p-3 bg-slate-50 text-slate-400 rounded-full w-12 h-12 mx-auto flex items-center justify-center">
                  <BookOpen className="h-6 w-6" />
                </div>
                <p className="text-xs font-bold text-slate-700">ยังไม่มีรายวิชาในภาคเรียน</p>
                <button
                  onClick={() => navigate("/teacher/courses")}
                  className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold cursor-pointer hover:bg-blue-700 transition"
                >
                  คลิกเพื่อเพิ่มรายวิชาแรก
                </button>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
                {recentCourses.map((courseItem) => (
                  <div
                    key={courseItem.id}
                    onClick={() => navigate(`/teacher/courses/${courseItem.id}`)}
                    className="p-5 flex items-center justify-between hover:bg-slate-50/50 transition duration-150 cursor-pointer"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="h-9 w-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold font-mono text-xs border border-indigo-100">
                        {courseItem.courseCode.substring(0, 2)}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-1.5 rounded">
                            {courseItem.courseCode}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">({courseItem.termLabel})</span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-800 mt-1">{courseItem.courseName}</h4>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Call Section */}
          <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-2xl border border-indigo-100 p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xs">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-indigo-100 rounded-xl text-indigo-700 hidden sm:block">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-sans font-bold text-slate-800 text-sm">
                  เริ่มต้นการสร้าง QR Code เช็คชื่อแบบปลอดภัย
                </h4>
                <p className="font-sans text-xs text-slate-500 mt-1">
                  โปรดตั้งค่าปีการศึกษาเพื่อลงทะเบียนวิชาเรียนเป็นลำดับแรก ก่อนเริ่มต้นการเปิดช่วงลงเวลาเข้าเรียน
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate("/teacher/terms")}
              className="flex items-center space-x-1.5 font-sans font-semibold text-xs text-indigo-600 hover:text-indigo-800 transition-colors py-2 px-3 rounded-lg hover:bg-indigo-50 cursor-pointer"
            >
              <span>เริ่มต้นตั้งค่าภาคเรียน</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="py-6 text-center border-t border-slate-200 bg-white">
        <p className="font-mono text-[10px] text-slate-400 tracking-wide uppercase">
          © {new Date().getFullYear()} Bangkok University · Teacher Console V1.0.0
        </p>
      </footer>
    </div>
  );
};

export default TeacherDashboard;
