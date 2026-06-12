import React, { useState, useEffect } from "react";
import { useAuth } from "../../auth/AuthProvider";
import { useRouter, useParams } from "../../routes/Router";
import { TeacherLayout } from "../../components/teacher/TeacherLayout";
import { SectionForm, SectionFormPayload } from "../../components/forms/SectionForm";
import {
  doc,
  getDoc,
  collection,
  query,
  onSnapshot,
  setDoc,
  deleteDoc,
  serverTimestamp
} from "firebase/firestore";
import { db } from "../../firebase";
import {
  ArrowLeft,
  BookOpen,
  Plus,
  Trash2,
  Edit2,
  ShieldAlert,
  Sliders,
  CheckCircle,
  Users,
  Calendar,
  Layers
} from "lucide-react";

interface CourseDoc {
  courseCode: string;
  courseName: string;
  termLabel: string;
  ownerUid: string;
}

interface SectionDoc {
  id: string;
  sectionName: string;
  plannedSessions: number;
  maxPoints: number;
  scoringMode: "plannedBased";
  ownerUid: string;
  createdAt: any;
  updatedAt: any;
  attendanceCount?: number; // starts at 0
  studentsCount?: number; // starts at 0
}

export const CourseDetailPage: React.FC = () => {
  const { user, userProfile } = useAuth();
  const { navigate } = useRouter();
  
  // Extract route parameters
  const { courseId } = useParams("/teacher/courses/:courseId");

  const [course, setCourse] = useState<CourseDoc | null>(null);
  const [sections, setSections] = useState<SectionDoc[]>([]);
  
  // Loading states
  const [courseLoading, setCourseLoading] = useState(true);
  const [sectionsLoading, setSectionsLoading] = useState(true);

  // Status flags
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form block control
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<SectionDoc | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Deletion confirmation control
  const [deletingSectionId, setDeletingSectionId] = useState<string | null>(null);
  const [confirmDeleteLoading, setConfirmDeleteLoading] = useState(false);

  // Role Protection Gate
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

  // Load Course Document Detail
  useEffect(() => {
    if (!courseId) return;

    const fetchCourse = async () => {
      try {
        const docRef = doc(db, "courses", courseId);
        const rSnap = await getDoc(docRef);
        if (rSnap.exists()) {
          const data = rSnap.data() as CourseDoc;
          // Security lookup check: Block other teachers from snooping
          if (data.ownerUid !== user?.uid) {
            setErrorMsg("คุณไม่มีสิทธิ์เข้าถึงรายวิชานี้");
            setCourse(null);
          } else {
            setCourse(data);
          }
        } else {
          setErrorMsg("ไม่พบข้อมูลรายวิชานี้ในระบบ");
        }
      } catch (err) {
        console.error(err);
        setErrorMsg("เกิดปัญหาขัดข้องขณะตรวจสอบข้อมูลวิชา");
      } finally {
        setCourseLoading(false);
      }
    };

    fetchCourse();
  }, [courseId, user]);

  // Load Sections lists & set real-time onSnapshot sync listener
  useEffect(() => {
    if (!courseId || !user) return;

    const mainQuery = query(
      collection(db, "courses", courseId, "sections")
    );

    const unsubscribe = onSnapshot(
      mainQuery,
      (snapshot) => {
        const rawSections: SectionDoc[] = [];
        snapshot.forEach((subDoc) => {
          const s = subDoc.data();
          rawSections.push({
            id: subDoc.id,
            sectionName: s.sectionName,
            plannedSessions: s.plannedSessions,
            maxPoints: s.maxPoints,
            scoringMode: s.scoringMode,
            ownerUid: s.ownerUid,
            createdAt: s.createdAt,
            updatedAt: s.updatedAt,
            attendanceCount: s.attendanceCount ?? 0,
            studentsCount: s.studentsCount ?? 0,
          });
        });

        // Sorting: section label ascending
        rawSections.sort((a, b) => a.sectionName.localeCompare(b.sectionName));
        setSections(rawSections);
        setSectionsLoading(false);
      },
      (err) => {
        console.error(err);
        setSectionsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [courseId, user]);

  // Handle Form triggers
  const handleOpenCreateForm = () => {
    setEditingSection(null);
    setIsFormOpen(true);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleOpenEditForm = (sec: SectionDoc) => {
    setEditingSection(sec);
    setIsFormOpen(true);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleFormSubmit = async (payload: SectionFormPayload) => {
    if (!user || !courseId) return;
    setFormLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      // 1. Duplication check: Validate that sectionName must be unique under the same courseId
      const isDuplicated = sections.some(
        (s) =>
          s.sectionName.toLowerCase() === payload.sectionName.trim().toLowerCase() &&
          (!editingSection || s.id !== editingSection.id)
      );

      if (isDuplicated) {
        throw new Error(`กลุ่มเรียน (Section) ${payload.sectionName} มีอยู่แล้วในรายวิชานี้`);
      }

      const derivedSectionId = editingSection ? editingSection.id : `sec_${Math.random().toString(36).substring(2, 11)}`;
      const secDocRef = doc(db, "courses", courseId, "sections", derivedSectionId);

      const sectionPayload = {
        sectionName: payload.sectionName.trim(),
        plannedSessions: payload.plannedSessions,
        maxPoints: payload.maxPoints,
        scoringMode: payload.scoringMode,
        ownerUid: user.uid,
        createdAt: editingSection ? editingSection.createdAt : serverTimestamp(),
        updatedAt: serverTimestamp(),
        attendanceCount: editingSection?.attendanceCount ?? 0,
        studentsCount: editingSection?.studentsCount ?? 0,
      };

      await setDoc(secDocRef, sectionPayload, { merge: true });

      setSuccessMsg(
        editingSection
          ? `แก้ไขข้อมูลกลุ่มเรียน Section ${payload.sectionName} เรียบร้อยแล้ว`
          : `ลงทะเบียนตั้งค่ากลุ่มเรียน (Section) ${payload.sectionName} สำเร็จ!`
      );
      setIsFormOpen(false);
      setEditingSection(null);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "ล้มเหลวในการลงทะเบียนกลุ่มเรียน");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteClick = (secId: string) => {
    setDeletingSectionId(secId);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const executeDeleteSection = async () => {
    if (!deletingSectionId || !courseId || !user) return;
    setConfirmDeleteLoading(true);
    setErrorMsg(null);

    try {
      const selectedSec = sections.find((s) => s.id === deletingSectionId);
      if (!selectedSec) {
        throw new Error("ไม่พบข้อมูลกลุ่มเรียนนี้");
      }

      // 2. Strict deletion rules: Verify section has 0 students and 0 sessions
      if (selectedSec.studentsCount && selectedSec.studentsCount > 0) {
        throw new Error(
          "ไม่สามารถลบกลุ่มเรียนนี้ได้ เนื่องจากตรวจพบบัญชีรายชื่อนักเรียนผูกอยู่อย่างน้อย 1 คน"
        );
      }
      if (selectedSec.attendanceCount && selectedSec.attendanceCount > 0) {
        throw new Error(
          "ไม่สามารถลบกลุ่มเรียนนี้ได้ เนื่องจากระบบตรวจพบประวัติคาบเรียนเช็คชื่อผูกอยู่ค้างค้าง"
        );
      }

      const secDocRef = doc(db, "courses", courseId, "sections", deletingSectionId);
      await deleteDoc(secDocRef);

      setSuccessMsg("ลบกลุ่มเรียนออกจากรายวิชาเรียบร้อยแล้ว");
      setDeletingSectionId(null);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "เกิดความผิดพลาดในการลบกลุ่มเรียนสำรวจ");
    } finally {
      setConfirmDeleteLoading(false);
    }
  };

  return (
    <TeacherLayout activeMenu="courses" title={course ? `${course.courseCode} - รายละเอียดรายวิชา` : "รายละเอียดรายวิชา"}>
      {/* Dynamic Breadcrumbs */}
      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500">
        <button
          onClick={() => navigate("/teacher/courses")}
          className="flex items-center space-x-1.5 hover:text-blue-600 transition cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>รายวิชาทั้งหมด</span>
        </button>
        <span>/</span>
        <span className="text-slate-800 truncate max-w-[200px]">
          {course ? `${course.courseCode} (${course.termLabel})` : "รายวิชา"}
        </span>
      </div>

      {/* Messages banner */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-250 text-emerald-800 p-4 rounded-xl flex items-start space-x-3 text-xs md:text-sm font-medium animate-fadeIn">
          <CheckCircle className="h-4.5 w-4.5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <p>{successMsg}</p>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-250 text-rose-800 p-4 rounded-xl flex items-start space-x-3 text-xs md:text-sm font-medium animate-fadeIn">
          <ShieldAlert className="h-4.5 w-4.5 text-rose-600 flex-shrink-0 mt-0.5" />
          <p>{errorMsg}</p>
        </div>
      )}

      {/* Course Core details summary */}
      {courseLoading ? (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center py-10">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600 mx-auto" />
          <span className="text-xs text-slate-400 mt-2 block">กำลังโหลดเนื้อหาวิชา...</span>
        </div>
      ) : course ? (
        <div className="bg-white p-6 rounded-2xl border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start space-x-3.5">
              <div className="h-12 w-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold border border-blue-200 flex-shrink-0">
                <Layers className="h-5.5 w-5.5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-150">
                    {course.courseCode}
                  </span>
                  <span className="text-xs font-mono font-semibold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded">
                    ปีการศึกษา: {course.termLabel}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-2">{course.courseName}</h3>
              </div>
            </div>

            {!isFormOpen && (
              <button
                onClick={handleOpenCreateForm}
                className="flex items-center justify-center space-x-1 px-4.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 font-semibold text-xs text-white shadow-sm transition cursor-pointer self-start sm:self-auto"
              >
                <Plus className="h-4 w-4" />
                <span>เพิ่ม Section</span>
              </button>
            )}
          </div>
        </div>
      ) : null}

      {/* Form Area */}
      {isFormOpen && (
        <div className="animate-fadeIn relative z-10">
          <SectionForm
            initialValues={editingSection ? {
              sectionName: editingSection.sectionName,
              plannedSessions: editingSection.plannedSessions,
              maxPoints: editingSection.maxPoints,
              scoringMode: editingSection.scoringMode,
            } : undefined}
            onSubmit={handleFormSubmit}
            onCancel={() => {
              setIsFormOpen(false);
              setEditingSection(null);
            }}
            loading={formLoading}
          />
        </div>
      )}

      {/* Confirmation of dynamic deletion */}
      {deletingSectionId && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 space-y-4 shadow-sm animate-shake">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 bg-rose-100 rounded-xl text-rose-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-sans font-bold text-sm text-slate-900">ยื่นยันลบกลุ่มเรียน (Section)?</h3>
              <p className="text-xs text-slate-600 mt-1">
                คุณแน่ใจหรือไม่ว่าต้องการลบกลุ่มคาบเรียน Section นี้ออกจากฐานข้อมูล? จะลบได้เฉพาะกลุ่มเรียนที่ไม่มีรายชื่อนักศึกษาค้าง และยังไม่มีบันทึกข้อมูลการเช็คชื่อเท่านั้น
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end space-x-3 border-t border-rose-200/50 pt-3">
            <button
              onClick={() => setDeletingSectionId(null)}
              disabled={confirmDeleteLoading}
              className="px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 border border-slate-205 rounded-xl cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              onClick={executeDeleteSection}
              disabled={confirmDeleteLoading}
              className="px-5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
            >
              {confirmDeleteLoading ? "กำลังลบ..." : "ใช่ลบกลุ่มเรียนนี้"}
            </button>
          </div>
        </div>
      )}

      {/* Sections Lists display cards */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">
          กลุ่มการเรียนที่ลงทะเบียนไว้ ({sections.length} รายการ)
        </h3>

        {sectionsLoading ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600 mx-auto" />
            <span className="text-xs text-slate-400 mt-2 block">กำลังโหลดกลุ่มเรียน...</span>
          </div>
        ) : sections.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
            <div className="mx-auto w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-400">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">ยังไม่มีรายชื่อกลุ่มผู้เรียน (Section)</p>
              <p className="text-[11px] text-slate-400 mt-0.5">คลิก "เพิ่ม Section" ด้านบนเพื่อจัดโครงสร้างกลุ่มเรียนและผู้สอนสแกนเช็คชื่อ</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sections.map((sec) => (
              <div
                key={sec.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-sm transition-all duration-150 flex flex-col justify-between"
              >
                {/* Header card info */}
                <div className="p-6 border-b border-slate-100 flex items-start justify-between">
                  <div>
                    <span className="bg-blue-50 text-blue-800 text-[10px] font-extrabold px-2.5 py-0.5 rounded border border-blue-100 uppercase tracking-wide font-mono">
                      SEC {sec.sectionName}
                    </span>
                    <h4 className="text-xs font-semibold text-slate-450 mt-1 font-mono">
                      Scoring: Planned-Based
                    </h4>
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => handleOpenEditForm(sec)}
                      className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-slate-50 border border-slate-200/40 transition cursor-pointer"
                      title="แก้ไข Section"
                    >
                      <Edit2 className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(sec.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-50 border border-slate-200/40 transition cursor-pointer"
                      title="ลบ Section"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Counter blocks */}
                <div className="p-6 grid grid-cols-2 gap-4 bg-slate-50/50">
                  <div className="flex items-center space-x-2.5">
                    <div className="h-8.5 w-8.5 bg-blue-50 text-blue-700 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-sans tracking-tight">นักเรียน</p>
                      <p className="text-xs font-bold text-slate-800 mt-0.5">{sec.studentsCount ?? 0} คน</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2.5">
                    <div className="h-8.5 w-8.5 bg-slate-100 text-slate-700 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-sans tracking-tight">รอบเช็คชื่อ</p>
                      <p className="text-xs font-bold text-slate-800 mt-0.5">{sec.attendanceCount ?? 0} ครั้ง</p>
                    </div>
                  </div>
                </div>

                {/* Additional score rules */}
                <div className="p-6 border-t border-slate-100 text-xs space-y-2">
                  <div className="flex items-center justify-between text-slate-500">
                    <span>จำนวนการสอนที่วางแผน:</span>
                    <span className="font-bold text-slate-800 font-mono">{sec.plannedSessions} คาบ</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-500">
                    <span>คะแนะเช็คชื่อเต็ม:</span>
                    <span className="font-bold text-slate-800 font-mono">{sec.maxPoints} คะแนน</span>
                  </div>

                  <div className="pt-4">
                    <button
                      onClick={() => navigate(`/teacher/courses/${courseId}/sections/${sec.id}`)}
                      className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition duration-150 flex items-center justify-center space-x-1.5 cursor-pointer"
                    >
                      <Sliders className="h-3.5 w-3.5" />
                      <span>เข้าจัดการกลุ่มเรียน (Console)</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </TeacherLayout>
  );
};
