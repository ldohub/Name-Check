import React, { useState, useEffect } from "react";
import { useAuth } from "../../auth/AuthProvider";
import { useRouter } from "../../routes/Router";
import { TeacherLayout } from "../../components/teacher/TeacherLayout";
import { CourseForm, CourseFormPayload } from "../../components/forms/CourseForm";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  serverTimestamp
} from "firebase/firestore";
import { db } from "../../firebase";
import {
  BookOpen,
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  AlertTriangle,
  CheckCircle,
  Filter,
  GraduationCap
} from "lucide-react";

interface AcademicTermDoc {
  id: string;
  label: string;
  isActive: boolean;
}

interface CourseDoc {
  id: string;
  courseCode: string;
  courseName: string;
  termId: string;
  termLabel: string;
  ownerUid: string;
  teacherEmail: string;
  createdAt: any;
  updatedAt: any;
  sectionsCount?: number; // local state tracker count
}

export const CourseManagementPage: React.FC = () => {
  const { user, userProfile } = useAuth();
  const { navigate } = useRouter();

  const [courses, setCourses] = useState<CourseDoc[]>([]);
  const [terms, setTerms] = useState<AcademicTermDoc[]>([]);
  const [selectedTermId, setSelectedTermId] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  // Status banners
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form parameters
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseDoc | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Confirm delete parameters
  const [deletingCourseId, setDeletingCourseId] = useState<string | null>(null);
  const [confirmDeleteLoading, setConfirmDeleteLoading] = useState(false);

  // Role Gate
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

  // Load user terms first for dropdown mapping
  useEffect(() => {
    if (!user) return;

    const queryTerms = query(
      collection(db, "academicTerms"),
      where("ownerUid", "==", user.uid)
    );

    const unsubTerms = onSnapshot(queryTerms, (snap) => {
      const activeTermList: AcademicTermDoc[] = [];
      let defaultSelectTerm = "all";

      snap.forEach((docRef) => {
        const d = docRef.data();
        activeTermList.push({
          id: docRef.id,
          label: d.label,
          isActive: d.isActive || false,
        });
        if (d.isActive) {
          defaultSelectTerm = docRef.id;
        }
      });

      setTerms(activeTermList);

      // Auto filter by the Active term on initial load if possible
      if (defaultSelectTerm !== "all" && selectedTermId === "all") {
        setSelectedTermId(defaultSelectTerm);
      }
    });

    return () => unsubTerms();
  }, [user]);

  // Load Course lists & listen to live data updates
  useEffect(() => {
    if (!user) return;

    const queryCourses = query(
      collection(db, "courses"),
      where("ownerUid", "==", user.uid)
    );

    const unsubCourses = onSnapshot(
      queryCourses,
      async (snap) => {
        const rawCourses: CourseDoc[] = [];
        snap.forEach((docRef) => {
          rawCourses.push({
            id: docRef.id,
            ...(docRef.data() as Omit<CourseDoc, "id">),
          });
        });

        // Resolve section count for each course dynamically
        const coursesWithSectionCount = await Promise.all(
          rawCourses.map(async (c) => {
            try {
              const secRef = collection(db, "courses", c.id, "sections");
              const secSnap = await getDocs(secRef);
              return { ...c, sectionsCount: secSnap.size };
            } catch (err) {
              return { ...c, sectionsCount: 0 };
            }
          })
        );

        // Sort: Code alphabetically
        coursesWithSectionCount.sort((a, b) => a.courseCode.localeCompare(b.courseCode));
        setCourses(coursesWithSectionCount);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setErrorMsg("ไม่สามารถเชื่อมโยงรายวิชาได้สำเร็จ");
        setLoading(false);
      }
    );

    return () => unsubCourses();
  }, [user]);

  // Handle addition & edits
  const handleOpenCreateForm = () => {
    setEditingCourse(null);
    setIsFormOpen(true);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleOpenEditForm = (c: CourseDoc) => {
    setEditingCourse(c);
    setIsFormOpen(true);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleFormSubmit = async (payload: CourseFormPayload) => {
    if (!user) return;
    setFormLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      // 1. Double check term mapping text label value
      const termObj = terms.find((t) => t.id === payload.termId);
      if (!termObj) {
        throw new Error("ไม่พบคะแนนภาคการศึกษาที่เลือก");
      }

      // 2. Duplication verify logic: Check if duplicate code code exists under that termId
      const dupQuery = query(
        collection(db, "courses"),
        where("ownerUid", "==", user.uid),
        where("termId", "==", payload.termId),
        where("courseCode", "==", payload.courseCode)
      );

      const dupDocs = await getDocs(dupQuery);
      const isDuplicated = dupDocs.docs.some(
        (docSnap) => !editingCourse || docSnap.id !== editingCourse.id
      );

      if (isDuplicated) {
        throw new Error(`รหัสวิชา ${payload.courseCode} มีอยู่แล้วในภาคการเรียน ${termObj.label}`);
      }

      const generatedId = editingCourse ? editingCourse.id : `course_${Math.random().toString(36).substring(2, 11)}`;
      const courseDocRef = doc(db, "courses", generatedId);

      const coursePayload = {
        courseCode: payload.courseCode,
        courseName: payload.courseName,
        termId: payload.termId,
        termLabel: termObj.label,
        ownerUid: user.uid,
        teacherEmail: user.email || "",
        createdAt: editingCourse ? editingCourse.createdAt : serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(courseDocRef, coursePayload, { merge: true });

      setSuccessMsg(
        editingCourse
          ? "บันทึกแก้ไขความเปลี่ยนแปลงรายวิชาเสร็จสิ้น"
          : "ลงทะเบียนโครงสร้างรายวิชาใหม่เรียบร้อยแล้ว!"
      );
      setIsFormOpen(false);
      setEditingCourse(null);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "ล้มเหลวในการลงทะเบียนรายวิชา");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteClick = (courseId: string) => {
    setDeletingCourseId(courseId);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const executeDeleteCourse = async () => {
    if (!deletingCourseId || !user) return;
    setConfirmDeleteLoading(true);
    setErrorMsg(null);

    try {
      // 1. Section constraints gate check: Prevent deletion if section counts are present
      const secSnap = await getDocs(collection(db, "courses", deletingCourseId, "sections"));
      if (!secSnap.empty) {
        throw new Error(
          "ไม่สามารถลบรานชื่อวิชานี้ได้ เนื่องจากคุณสร้างกลุ่มเรียน (Section) บันทึกไว้แล้วอย่างน้อย 1 รายการ กรุณาเข้าไปลบกลุ่มการเรียนทั้งหมดของวิชานี้ออกก่อน"
        );
      }

      await deleteDoc(doc(db, "courses", deletingCourseId));
      setSuccessMsg("ลบวิชาเรียบร้อยแล้ว");
      setDeletingCourseId(null);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "เกิดปัญหาระลึกการประมวลผลลบวิชา");
    } finally {
      setConfirmDeleteLoading(false);
    }
  };

  // UI calculations filter
  const filteredCourses = courses.filter((c) => {
    if (selectedTermId === "all") return true;
    return c.termId === selectedTermId;
  });

  return (
    <TeacherLayout activeMenu="courses" title="จัดการโครงสร้างรายวิชา">
      {/* Feed Messages */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-250 text-emerald-800 p-4 rounded-xl flex items-start space-x-3 text-xs md:text-sm font-medium">
          <CheckCircle className="h-4.5 w-4.5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <p>{successMsg}</p>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-250 text-rose-800 p-4 rounded-xl flex items-start space-x-3 text-xs md:text-sm font-medium">
          <AlertTriangle className="h-4.5 w-4.5 text-rose-600 flex-shrink-0 mt-0.5" />
          <p>{errorMsg}</p>
        </div>
      )}

      {/* Explanatory introduction card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <h2 className="text-sm font-bold text-slate-800">รายวิชาเรียน</h2>
          <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
            สร้าง จัดหมวดหมู่อีเมล์วิชา และจัดการกลุ่มเข้าเรียน (Section) ในแต่ละรายวิชาที่อาจารย์รับภาระหน้าที่รับผิดชอบ
            เพื่อเตรียมการสแกนเช็คชื่อด้วย Dynamic QR Code
          </p>
        </div>
        {!isFormOpen && terms.length > 0 && (
          <button
            onClick={handleOpenCreateForm}
            className="flex items-center justify-center space-x-1.5 px-5 py-3 rounded-xl bg-blue-600 text-white font-semibold text-xs hover:bg-blue-700 transition shadow-sm cursor-pointer self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>เพิ่มรายวิชา</span>
          </button>
        )}
      </div>

      {/* Form Area */}
      {isFormOpen && (
        <div className="mt-2 animate-fadeIn relative z-10">
          <CourseForm
            initialValues={editingCourse ? {
              termId: editingCourse.termId,
              courseCode: editingCourse.courseCode,
              courseName: editingCourse.courseName,
            } : undefined}
            terms={terms.map((t) => ({ id: t.id, label: t.label }))}
            onSubmit={handleFormSubmit}
            onCancel={() => {
              setIsFormOpen(false);
              setEditingCourse(null);
            }}
            loading={formLoading}
          />
        </div>
      )}

      {/* Course Deletion Confirmation Drawer */}
      {deletingCourseId && (
        <div className="bg-rose-50 border border-rose-250 rounded-2xl p-6 space-y-4 shadow-sm animate-shake">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 bg-rose-100 rounded-xl text-rose-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-sans font-bold text-sm text-slate-900">ยืนยันการลบโครงสร้างรายวิชา</h3>
              <p className="text-xs text-slate-600 mt-1">
                การลบจะลบโครงสร้างเฉพาะตัววิชานี้ และสามารถลบได้เฉพาะวิชาที่ไม่มีกลุ่มเรียน (Section) บันทึกค้างอยู่เท่านั้น
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end space-x-3 border-t border-rose-200/50 pt-3">
            <button
              onClick={() => setDeletingCourseId(null)}
              disabled={confirmDeleteLoading}
              className="px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              onClick={executeDeleteCourse}
              disabled={confirmDeleteLoading}
              className="px-5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
            >
              {confirmDeleteLoading ? "กำลังดำเนินการ..." : "ใช่, ลบรายวิชานี้"}
            </button>
          </div>
        </div>
      )}

      {/* Controls: FILTER PANEL */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-2">
            <BookOpen className="h-4 w-4 text-slate-500" />
            <span>รายการวิชา ({filteredCourses.length})</span>
          </h3>

          {/* Filtering Dropdown selection */}
          <div className="flex items-center space-x-2">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-xs font-semibold text-slate-500">กรองตามภาคเรียน:</span>
            <select
              value={selectedTermId}
              onChange={(e) => setSelectedTermId(e.target.value)}
              className="border border-slate-200 bg-white rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">แสดงทั้งหมด</option>
              {terms.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label} {t.isActive ? "(ปัจจุบัน)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Content body showing course lists */}
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs flex flex-col items-center justify-center space-y-2">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
            <span>กำลังเรียกข้อมูลรายวิชา...</span>
          </div>
        ) : terms.length === 0 ? (
          <div className="py-16 text-center px-6 space-y-4">
            <div className="mx-auto w-12 h-12 bg-amber-50 text-amber-600 border border-amber-100 rounded-2xl flex items-center justify-center">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">กรุณาสร้างปีการศึกษาก่อน</p>
              <p className="text-[11px] text-slate-400 mt-1">
                ระบบตรวจพบว่าคุณยังไม่มีข้อมูลปีการศึกษา / ภาคเรียนหลัก
              </p>
            </div>
            <button
              onClick={() => navigate("/teacher/terms")}
              className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold cursor-pointer shadow hover:bg-blue-700 transition"
            >
              ไปหน้าสร้างภาคการศึกษา
            </button>
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-3">
            <div className="mx-auto w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">ไม่พบบันทึกรายวิชาเรียน</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {selectedTermId === "all" ? "ยังไม่มีรายวิชาเรียนของคุณ" : "ไม่มีข้อมูลวิชาเรียนภายในตัวเลือกรหัสเทอมการศึกษานี้"}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 divide-y divide-slate-100">
            {filteredCourses.map((c) => (
              <div
                key={c.id}
                className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/40 transition-colors"
              >
                <div className="flex items-start space-x-4">
                  <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-700 border border-blue-100/50 flex flex-shrink-0 items-center justify-center font-bold">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                        {c.courseCode}
                      </span>
                      <span className="text-xs font-semibold text-slate-400 font-mono">
                        ({c.termLabel})
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-800 mt-1">
                      {c.courseName}
                    </h4>
                    <p className="text-xs text-slate-500 font-sans mt-0.5 flex items-center space-x-1.5">
                      <span>จำนวนกลุ่มคาบเรียนที่สร้างแล้ว:</span>
                      <span className="font-bold text-slate-700">{c.sectionsCount || 0} กลุ่มเรียน</span>
                    </p>
                  </div>
                </div>

                {/* Operations */}
                <div className="flex items-center gap-2 mt-2 md:mt-0">
                  <button
                    onClick={() => navigate(`/teacher/courses/${c.id}`)}
                    className="flex items-center space-x-1 px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition cursor-pointer"
                  >
                    <span>จัดการกลุ่ม (Sections)</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => handleOpenEditForm(c)}
                    className="p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-50 rounded-xl border border-slate-200/50 transition cursor-pointer bg-white"
                    title="แก้ไขรายวิชา"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteClick(c.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-slate-50 rounded-xl border border-slate-200/50 transition cursor-pointer bg-white"
                    title="ลบรายวิชา"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </TeacherLayout>
  );
};
