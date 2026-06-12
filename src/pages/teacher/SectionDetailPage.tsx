import React, { useState, useEffect } from "react";
import { useAuth } from "../../auth/AuthProvider";
import { useRouter, useParams } from "../../routes/Router";
import { TeacherLayout } from "../../components/teacher/TeacherLayout";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../firebase";
import {
  ArrowLeft,
  Users,
  Calendar,
  CheckCircle,
  FileSpreadsheet,
  QrCode,
  ShieldAlert,
  Info,
  Calculator,
  Percent,
  PlayCircle
} from "lucide-react";

interface CourseDoc {
  courseCode: string;
  courseName: string;
  termLabel: string;
  ownerUid: string;
}

interface SectionDoc {
  sectionName: string;
  plannedSessions: number;
  maxPoints: number;
  scoringMode: "plannedBased";
  ownerUid: string;
  attendanceCount?: number;
  studentsCount?: number;
}

export const SectionDetailPage: React.FC = () => {
  const { user, userProfile } = useAuth();
  const { navigate } = useRouter();

  // Extract path parameters from useParams
  const { courseId, sectionId } = useParams("/teacher/courses/:courseId/sections/:sectionId");

  const [course, setCourse] = useState<CourseDoc | null>(null);
  const [section, setSection] = useState<SectionDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Notifications for future operations
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Role gate auth check
  useEffect(() => {
    if (!user) {
      navigate("/");
      return;
    }
    if (userProfile && userProfile.role !== "teacher") {
      if (userProfile.role === "blocked") {
        navigate("/access-denied");
      } else {
        navigate("/");
      }
    }
  }, [user, userProfile, navigate]);

  // Load course and section data from collections
  useEffect(() => {
    if (!courseId || !sectionId) return;

    const loadData = async () => {
      try {
        // Load parent course doc
        const courseRef = doc(db, "courses", courseId);
        const courseSnap = await getDoc(courseRef);

        if (!courseSnap.exists()) {
          setErrorMsg("ไม่พบรายวิชานี้ในระบบ");
          setLoading(false);
          return;
        }

        const courseData = courseSnap.data() as CourseDoc;
        
        // Security gate check
        if (courseData.ownerUid !== user?.uid) {
          setErrorMsg("คุณไม่มีสิทธิ์เข้าถึงรายวิชานี้");
          setLoading(false);
          return;
        }

        setCourse(courseData);

        // Load section subcollection doc
        const sectionRef = doc(db, "courses", courseId, "sections", sectionId);
        const sectionSnap = await getDoc(sectionRef);

        if (!sectionSnap.exists()) {
          setErrorMsg("ไม่พบรายละเอียดกลุ่มการเรียนนี้");
        } else {
          setSection(sectionSnap.data() as SectionDoc);
        }

      } catch (err) {
        console.error(err);
        setErrorMsg("เกิดข้อผิดพลาดในการโหลดรายละเอียดข้อมูล");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [courseId, sectionId, user]);

  const handleActionClick = (featureName: string) => {
    setActionNotice(`ขออภัย! ระบบเปิดขึ้นเพื่อการสาธิต (Preview Mode) ขณะนี้โมดูล "${featureName}" ของกลุ่มเรียนยังไม่ได้เริ่มส่งงานในชุดนี้ โดยจะเริ่มทำงานจริงในขั้นตอนต่อไป`);
    setTimeout(() => {
      setActionNotice(null);
    }, 5000);
  };

  return (
    <TeacherLayout
      activeMenu="courses"
      title={course && section ? `${course.courseCode} Sec ${section.sectionName}` : "กลุ่มเรียน"}
    >
      {/* Breadcrumb line navigation */}
      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500">
        <button
          onClick={() => navigate("/teacher/courses")}
          className="hover:text-blue-600 transition cursor-pointer"
        >
          รายวิชาทั้งหมด
        </button>
        <span>/</span>
        <button
          onClick={() => navigate(`/teacher/courses/${courseId}`)}
          className="hover:text-blue-600 truncate max-w-[120px] transition cursor-pointer"
        >
          {course ? course.courseCode : "วิชา"}
        </button>
        <span>/</span>
        <span className="text-slate-800">กลุ่มเรียน Sec {section ? section.sectionName : ""}</span>
      </div>

      {actionNotice && (
        <div className="bg-blue-50 border border-blue-200 text-blue-700 p-4 rounded-xl flex items-start space-x-3 text-xs font-semibold animate-fadeIn">
          <Info className="h-5 w-5 text-blue-600 flex-shrink-0" />
          <p>{actionNotice}</p>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-250 text-rose-800 p-4 rounded-xl flex items-start space-x-3 text-xs font-semibold animate-fadeIn">
          <ShieldAlert className="h-5 w-5 text-rose-600 flex-shrink-0" />
          <p>{errorMsg}</p>
        </div>
      )}

      {loading ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600 mx-auto" />
          <span className="text-xs text-slate-400 mt-2 block font-sans">กำลังประสานฐานข้อมูล...</span>
        </div>
      ) : course && section ? (
        <div className="space-y-6">
          {/* Header block with summary */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <span className="bg-blue-600 text-white font-mono text-xs font-bold px-3 py-1 rounded-lg">
                  SEC {section.sectionName}
                </span>
                <span className="text-xs text-slate-400 font-semibold bg-slate-100 px-2 rounded py-0.5">
                  เทอม: {course.termLabel}
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 font-sans tracking-tight">
                {course.courseCode} : {course.courseName}
              </h2>
              <p className="text-xs text-slate-500 font-sans leading-relaxed">
                กลุ่มห้องเรียนสำหรับการสแกนลงชื่อเข้าห้อง ตรวจสอบประวัติ และพิมพ์สถิติคลิกตามขั้นตอนจัดการ
              </p>
            </div>

            <div className="flex items-center flex-shrink-0">
              <button
                onClick={() => navigate(`/teacher/courses/${courseId}`)}
                className="flex items-center space-x-2 px-4.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-xs transition cursor-pointer bg-white"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>กลับไปหน้ารายวิชา</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics stats row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Metric 1 */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex items-start space-x-4">
              <div className="p-3 rounded-xl bg-blue-50 text-blue-700">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-sans">จำนวนนักศึกษาทั้งหมด</p>
                <h3 className="text-xl font-extrabold text-slate-900 font-mono mt-0.5">{section.studentsCount ?? 0} คน</h3>
                <p className="text-[10px] text-slate-400 mt-1 leading-normal">นับที่ลงทะเบียนเชื่อมกับ section นี้</p>
              </div>
            </div>

            {/* Metric 2 */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex items-start space-x-4">
              <div className="p-3 rounded-xl bg-slate-100 text-slate-700">
                <Calendar className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-sans">จำนวนเช็คชื่อเสร็จแล้ว</p>
                <h3 className="text-xl font-extrabold text-slate-900 font-mono mt-0.5">{section.attendanceCount ?? 0} ครั้ง</h3>
                <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                  แผนงานทั้งหมด: {section.plannedSessions} คาบการสอน
                </p>
              </div>
            </div>

            {/* Metric 3 */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex items-start space-x-4">
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700">
                <Percent className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-sans">คำนวณอัตราความสำเร็จ</p>
                <h3 className="text-xl font-extrabold text-slate-900 font-mono mt-0.5">
                  {section.attendanceCount && section.plannedSessions
                    ? `${Math.round((section.attendanceCount / section.plannedSessions) * 100)}%`
                    : "0%"}
                </h3>
                <p className="text-[10px] text-slate-400 mt-1 leading-normal">เทียบประวัติการเช็คชื่อตามเป้าหมาย</p>
              </div>
            </div>
          </div>

          {/* Formula calculation card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center space-x-2 text-slate-800">
              <Calculator className="h-4.5 w-4.5 text-blue-600" />
              <h3 className="font-sans font-bold text-xs uppercase tracking-wide">สัดส่วนสูตรคะแนนกลุ่มการเรียน</h3>
            </div>
            <div className="mt-3 bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-1.5 font-sans">
              <p className="text-xs text-slate-650 leading-relaxed">
                การเก็บคะแนนเช็คชื่อเข้าห้องเรียนของกลุ่มกลุ่มนี้ กำหนดค่าแบบ{" "}
                <strong className="text-slate-800">Planned-Based Multi-Scoring ({section.scoringMode})</strong>
              </p>
              <div className="border-t border-slate-200/50 my-2 pt-2 text-[11px] font-mono text-slate-500 leading-normal">
                - จำนวนครั้งเช็คชื่อเป้าหมาย (Planned Sessions) = {section.plannedSessions} ครั้ง<br />
                - คะแนนเต็มการลงชื่อเข้าเรียน (Max Points) = {section.maxPoints} คะแนน<br />
                - <strong className="text-blue-700 font-bold">สูตรคำนวณ: คะแนนสะสม = (เข้าเรียนจริง [Actual] / {section.plannedSessions}) * {section.maxPoints}</strong>
              </div>
            </div>
          </div>

          {/* Core Operations trigger links */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest pl-1 font-sans">
              เครื่องมืออำนวยความสะดวกการเช็คชื่อเข้าเรียน
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Button A */}
              <button
                onClick={() => handleActionClick("อัปโหลดรายชื่อนักศึกษา")}
                className="flex flex-col items-center justify-center text-center p-6 bg-slate-50 hover:bg-slate-100/70 border border-slate-200 rounded-2xl transition duration-150 cursor-pointer text-slate-700 space-y-2.5 group"
              >
                <div className="p-3 bg-blue-50 text-blue-700 rounded-xl group-hover:scale-105 transition-transform">
                  <FileSpreadsheet className="h-5.5 w-5.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold font-sans">อัปโหลดรายชื่อนักศึกษา</h4>
                  <p className="text-[10px] text-slate-400 mt-1">นำเข้าไฟล์ Excel/CSV บัญชีรายชื่อในคลาส</p>
                </div>
              </button>

              {/* Button B */}
              <button
                onClick={() => handleActionClick("เปิดเช็คชื่อด้วย QR Code")}
                className="flex flex-col items-center justify-center text-center p-6 bg-slate-50 hover:bg-slate-100/70 border border-slate-200 rounded-2xl transition duration-150 cursor-pointer text-slate-700 space-y-2.5 group"
              >
                <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl group-hover:scale-105 transition-transform">
                  <PlayCircle className="h-5.5 w-5.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold font-sans">เปิด Session เช็คชื่อเข้าเรียน</h4>
                  <p className="text-[10px] text-slate-400 mt-1">เริ่มต้นเปิดแสดงผล Dynamic QR Code หน้าจอผู้สอน</p>
                </div>
              </button>

              {/* Button C */}
              <button
                onClick={() => handleActionClick("ดูรายงานเช็กชื่อเข้าห้อง")}
                className="flex flex-col items-center justify-center text-center p-6 bg-slate-50 hover:bg-slate-100/70 border border-slate-200 rounded-2xl transition duration-150 cursor-pointer text-slate-700 space-y-2.5 group"
              >
                <div className="p-3 bg-amber-50 text-amber-600 rounded-xl group-hover:scale-105 transition-transform">
                  <Percent className="h-5.5 w-5.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold font-sans">เรียกรายงานสถิติเช็คชื่อ</h4>
                  <p className="text-[10px] text-slate-400 mt-1">แสดงผล ตารางเช็คชื่อ ตรวจสอบ และสรุปรายคน</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </TeacherLayout>
  );
};
