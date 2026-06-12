import React, { useState, useEffect } from "react";
import { useAuth } from "../../auth/AuthProvider";
import { useRouter } from "../../routes/Router";
import { TeacherLayout } from "../../components/teacher/TeacherLayout";
import { TermForm, TermFormPayload } from "../../components/forms/TermForm";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  writeBatch,
  serverTimestamp
} from "firebase/firestore";
import { db } from "../../firebase";
import {
  CalendarDays,
  Plus,
  Trash2,
  Edit2,
  CheckCircle,
  AlertTriangle,
  Info
} from "lucide-react";

interface AcademicTermDoc {
  id: string;
  academicYear: string;
  semester: string;
  label: string;
  isActive: boolean;
  ownerUid: string;
  teacherEmail: string;
  createdAt: any;
  updatedAt: any;
}

export const TermManagementPage: React.FC = () => {
  const { user, userProfile } = useAuth();
  const { navigate } = useRouter();

  const [terms, setTerms] = useState<AcademicTermDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form toggles
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTerm, setEditingTerm] = useState<AcademicTermDoc | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Deletion state
  const [deletingTermId, setDeletingTermId] = useState<string | null>(null);
  const [confirmDeleteLoading, setConfirmDeleteLoading] = useState(false);

  // Verify Role & Auth Access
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

  // Load terms with real-time sync config
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "academicTerms"),
      where("ownerUid", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetched: AcademicTermDoc[] = [];
        snapshot.forEach((docSnap) => {
          fetched.push({
            id: docSnap.id,
            ...(docSnap.data() as Omit<AcademicTermDoc, "id">),
          });
        });

        // Sort: Active first, then Year desc, then Semester desc
        fetched.sort((a, b) => {
          if (a.isActive && !b.isActive) return -1;
          if (!a.isActive && b.isActive) return 1;
          const yrDiff = b.academicYear.localeCompare(a.academicYear);
          if (yrDiff !== 0) return yrDiff;
          return b.semester.localeCompare(a.semester);
        });

        setTerms(fetched);
        setLoading(false);
      },
      (err) => {
        console.error("Error terms fetch: ", err);
        setErrorMsg("ไม่สามารถโหลดข้อมูลปีการศึกษาจาก Firestore ได้");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Handlers
  const handleOpenCreateForm = () => {
    setEditingTerm(null);
    setIsFormOpen(true);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleOpenEditForm = (term: AcademicTermDoc) => {
    setEditingTerm(term);
    setIsFormOpen(true);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleFormSubmit = async (payload: TermFormPayload) => {
    if (!user) return;
    setFormLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const generatedLabel = `${payload.semester}/${payload.academicYear}`;

    try {
      // 1. Strict Duplication Check
      const dupQuery = query(
        collection(db, "academicTerms"),
        where("ownerUid", "==", user.uid),
        where("academicYear", "==", payload.academicYear),
        where("semester", "==", payload.semester)
      );
      const dupSnap = await getDocs(dupQuery);

      const isDuplicated = dupSnap.docs.some(
        (docSnap) => !editingTerm || docSnap.id !== editingTerm.id
      );

      if (isDuplicated) {
        throw new Error(`ปีการศึกษา ${payload.academicYear} ภาคเรียนที่ ${payload.semester} มีอยู่ในระบบแล้ว`);
      }

      const batch = writeBatch(db);
      let targetId = editingTerm ? editingTerm.id : `term_${Math.random().toString(36).substring(2, 11)}`;

      const docRef = doc(db, "academicTerms", targetId);

      // 2. Handle single Active Rule: If this term is active, deactivate other terms
      if (payload.isActive) {
        terms.forEach((termItem) => {
          if (termItem.id !== targetId && termItem.isActive) {
            const refOther = doc(db, "academicTerms", termItem.id);
            batch.update(refOther, {
              isActive: false,
              updatedAt: serverTimestamp(),
            });
          }
        });
      }

      const termData = {
        academicYear: payload.academicYear,
        semester: payload.semester,
        label: generatedLabel,
        isActive: payload.isActive,
        ownerUid: user.uid,
        teacherEmail: user.email || "",
        createdAt: editingTerm ? editingTerm.createdAt : serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      batch.set(docRef, termData, { merge: true });

      await batch.commit();

      setSuccessMsg(
        editingTerm
          ? "แก้ไขข้อมูลปีการศึกษา/ภาคเรียน เรียบร้อยแล้ว"
          : "เพิ่มปีการศึกษา/ภาคเรียน เรียบร้อยแล้ว"
      );
      setIsFormOpen(false);
      setEditingTerm(null);
    } catch (err: any) {
      console.error("Form submit error: ", err);
      setErrorMsg(err.message || "เกิดข้อผิดพลาดในการเซฟข้อมูลไปยังฐานข้อมูล");
    } finally {
      setFormLoading(false);
    }
  };

  const handleSetTermActive = async (term: AcademicTermDoc) => {
    if (!user) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const batch = writeBatch(db);

      // Deactivate all others
      terms.forEach((t) => {
        if (t.id !== term.id && t.isActive) {
          batch.update(doc(db, "academicTerms", t.id), {
            isActive: false,
            updatedAt: serverTimestamp(),
          });
        }
      });

      // Activate this one
      batch.update(doc(db, "academicTerms", term.id), {
        isActive: true,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setSuccessMsg(`เปลี่ยนสถานะภาคเรียน ${term.label} เป็น Active เรียบร้อยแล้ว`);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("ไม่สามารถแก้ไขระบบเทอมหลักได้");
    }
  };

  const handleDeleteClick = (termId: string) => {
    setDeletingTermId(termId);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const executeDelete = async () => {
    if (!deletingTermId || !user) return;
    setConfirmDeleteLoading(true);
    setErrorMsg(null);

    try {
      // 1. Strict Verification Check: Ensure no courses are bound to this termId
      const courseQuery = query(
        collection(db, "courses"),
        where("ownerUid", "==", user.uid),
        where("termId", "==", deletingTermId)
      );
      const coursesSnap = await getDocs(courseQuery);

      if (!coursesSnap.empty) {
        throw new Error(
          "ไม่สามารถลบภาคเรียนนี้ได้ เนื่องจากยังมีรายวิชาเรียน (Course) ผูกกับระบบข้อมูลเทอมนี้อยู่ กรุณาลบวิชาที่เกี่ยวข้องออกก่อน"
        );
      }

      await deleteDoc(doc(db, "academicTerms", deletingTermId));
      setSuccessMsg("ลบข้อมูลภาคการศึกษาสำเร็จเรียบร้อยแล้ว");
      setDeletingTermId(null);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "ลบข้อมูลล้มเหลว");
    } finally {
      setConfirmDeleteLoading(false);
    }
  };

  return (
    <TeacherLayout activeMenu="terms" title="จัดการปีการศึกษา & ภาคเรียน">
      {/* Messages */}
      {successMsg && (
        <div className="bg-emerald-55 bg-opacity-10 border border-emerald-250 text-emerald-800 p-4 rounded-xl flex items-start space-x-3 text-xs md:text-sm font-medium">
          <CheckCircle className="h-4.5 w-4.5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <p>{successMsg}</p>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-55 bg-opacity-10 border border-rose-250 text-rose-800 p-4 rounded-xl flex items-start space-x-3 text-xs md:text-sm font-medium">
          <AlertTriangle className="h-4.5 w-4.5 text-rose-600 flex-shrink-0 mt-0.5" />
          <p>{errorMsg}</p>
        </div>
      )}

      {/* Intro details card & action trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <h2 className="text-sm font-bold text-slate-800">ปีการศึกษาและภาคเรียน</h2>
          <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
            จัดการและจัดระเบียบโครงสร้างข้อมูลการสอนในแต่ละเทอม สำหรับใช้จับคู่วิชาเรียน
            ระบบแนะนำให้เปิดใช้งานสถานะ (Active) ไว้เป็นปัจจุบัน เพื่อคัดกรองข้อมูลได้ง่ายขึ้น
          </p>
        </div>
        {!isFormOpen && (
          <button
            onClick={handleOpenCreateForm}
            className="flex items-center justify-center space-x-1.5 px-5 py-3 rounded-xl bg-blue-600 text-white font-semibold text-xs hover:bg-blue-700 transition shadow-sm cursor-pointer self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>เพิ่มปีการศึกษา / ภาคเรียน</span>
          </button>
        )}
      </div>

      {/* Edit/Create Form Container */}
      {isFormOpen && (
        <div className="mt-2 animate-fadeIn relative z-10">
          <TermForm
            initialValues={editingTerm ? {
              academicYear: editingTerm.academicYear,
              semester: editingTerm.semester,
              isActive: editingTerm.isActive,
            } : undefined}
            onSubmit={handleFormSubmit}
            onCancel={() => {
              setIsFormOpen(false);
              setEditingTerm(null);
            }}
            loading={formLoading}
          />
        </div>
      )}

      {/* Confirm Deletion Custom Dialogue Card */}
      {deletingTermId && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 space-y-4 shadow-sm animate-shake">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 bg-rose-100 rounded-xl text-rose-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-sans font-bold text-sm text-slate-900">โปรดยืนยันการลบข้อมูล</h3>
              <p className="text-xs text-slate-600 mt-1">
                คุณแน่ใจหรือไม่ว่าต้องการลบปีการศึกษา/ภาคเรียนนี้ออกจากระบบ? ข้อมูลการศึกษาทั้งหมดจะไม่สามารถกู้คืนได้ และลบได้เฉพาะภาคเรียนที่ยังไม่มีรายวิชาผูกอยู่เท่านั้น
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end space-x-3 border-t border-rose-200/50 pt-3">
            <button
              onClick={() => setDeletingTermId(null)}
              disabled={confirmDeleteLoading}
              className="px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 border border-slate-250/20 rounded-xl transition cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              onClick={executeDelete}
              disabled={confirmDeleteLoading}
              className="px-5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition cursor-pointer"
            >
              {confirmDeleteLoading ? "กำลังตรวจสอบและลบ..." : "ใช่, ฉันต้องการลบ"}
            </button>
          </div>
        </div>
      )}

      {/* Main List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-700 font-sans uppercase tracking-wider">
            รายการปีการศึกษาและภาคเรียน ({terms.length})
          </h3>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center space-y-2">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
            <span>กำลังดึงข้อมูล...</span>
          </div>
        ) : terms.length === 0 ? (
          <div className="py-16 text-center space-y-4">
            <div className="mx-auto w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400">
              <CalendarDays className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">ไม่มีข้อมูลภาคการศึกษา</p>
              <p className="text-[11px] text-slate-400 mt-1">เริ่มต้นใช้งานด้วยการคลิกเพิ่มปีการศึกษา / ภาคเรียนด้านบน</p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {terms.map((term) => (
              <div
                key={term.id}
                className={`p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  term.isActive ? "bg-blue-50/20" : "hover:bg-slate-50/50"
                }`}
              >
                <div className="flex items-center space-x-4">
                  <div
                    className={`h-11 w-11 rounded-xl flex items-center justify-center ${
                      term.isActive
                        ? "bg-blue-150/40 text-blue-700 border border-blue-200"
                        : "bg-slate-100 text-slate-500 border border-slate-200"
                    }`}
                  >
                    <CalendarDays className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="text-sm font-bold text-slate-800">
                        ภาคเรียนที่ {term.semester} ปี {term.academicYear}
                      </h4>
                      {term.isActive && (
                        <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-100 flex items-center space-x-1">
                          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block" />
                          <span>กำลังใช้งาน</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Label ID: <span className="font-mono font-bold text-slate-500">{term.label}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center flex-wrap gap-2">
                  {!term.isActive && (
                    <button
                      onClick={() => handleSetTermActive(term)}
                      className="px-3.5 py-2 text-[11px] font-bold text-slate-600 bg-white border border-slate-200 hover:border-slate-350 hover:bg-slate-50 rounded-xl transition cursor-pointer"
                    >
                      ตั้งเป็น Active
                    </button>
                  )}
                  <button
                    onClick={() => handleOpenEditForm(term)}
                    className="p-2 text-slate-500 hover:text-blue-600 bg-slate-50 border border-slate-200/50 hover:bg-white rounded-xl transition cursor-pointer"
                    title="แก้ไขภาคการศึกษา"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteClick(term.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 bg-slate-50 border border-slate-200/50 hover:bg-white rounded-xl transition cursor-pointer"
                    title="ลบภาคการศึกษา"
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
