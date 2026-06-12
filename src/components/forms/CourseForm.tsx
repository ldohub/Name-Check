import React, { useState, useEffect } from "react";
import { X, Check } from "lucide-react";

export interface CourseFormPayload {
  termId: string;
  courseCode: string;
  courseName: string;
}

interface TermOption {
  id: string;
  label: string;
}

interface CourseFormProps {
  initialValues?: CourseFormPayload;
  terms: TermOption[];
  onSubmit: (data: CourseFormPayload) => Promise<void>;
  onCancel: () => void;
  loading: boolean;
}

export const CourseForm: React.FC<CourseFormProps> = ({
  initialValues,
  terms,
  onSubmit,
  onCancel,
  loading,
}) => {
  const [termId, setTermId] = useState(initialValues?.termId || "");
  const [courseCode, setCourseCode] = useState(initialValues?.courseCode || "");
  const [courseName, setCourseName] = useState(initialValues?.courseName || "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialValues) {
      setTermId(initialValues.termId);
      setCourseCode(initialValues.courseCode);
      setCourseName(initialValues.courseName);
    } else if (terms.length > 0 && !termId) {
      // Auto-select first term option in list if we are creating
      setTermId(terms[0].id);
    }
  }, [initialValues, terms]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const codeTrimmed = courseCode.trim().toUpperCase();
    const nameTrimmed = courseName.trim();

    if (!termId) {
      setErrorMsg("กรุณาเลือกภาคการศึกษา");
      return;
    }

    if (!codeTrimmed) {
      setErrorMsg("กรุณากรอกรหัสวิชา");
      return;
    }

    if (!nameTrimmed) {
      setErrorMsg("กรุณากรอกชื่อรายวิชา");
      return;
    }

    try {
      await onSubmit({
        termId,
        courseCode: codeTrimmed,
        courseName: nameTrimmed,
      });
    } catch (err: any) {
      setErrorMsg(err.message || "เกิดข้อผิดพลาดในการสำรวจวิชา");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 bg-white p-6 rounded-2xl border border-slate-200">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="font-sans font-bold text-slate-950 text-sm">
          {initialValues ? "แก้ไขข้อมูลรายวิชา" : "เพิ่มรายวิญญาณวิชา"}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-50 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium font-sans">
          {errorMsg}
        </div>
      )}

      {/* Select Term */}
      <div className="flex flex-col space-y-1.5">
        <label className="text-xs font-semibold text-slate-500">ปีการศึกษา / ภาคเรียน</label>
        {terms.length === 0 ? (
          <div className="text-xs text-amber-600 bg-amber-50 rounded-xl p-3 border border-amber-100">
            ยังไม่มีปีการศึกษา กรุณาสร้างภาคเรียนอย่างน้อย 1 รายการก่อนที่จะลงทะเบียนวิชาเรียน
          </div>
        ) : (
          <select
            value={termId}
            onChange={(e) => setTermId(e.target.value)}
            disabled={loading || !!initialValues} // In edit mode, usually don't change the term
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-55/40 text-slate-800 disabled:opacity-50 font-sans"
          >
            {terms.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Course Code */}
        <div className="md:col-span-1 flex flex-col space-y-1.5">
          <label className="text-xs font-semibold text-slate-500">รหัสวิชา (e.g. CS101, IT304)</label>
          <input
            type="text"
            placeholder="รหัสวิชา"
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value)}
            disabled={loading}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-55/40 text-slate-800 font-mono disabled:opacity-50"
          />
        </div>

        {/* Course Name */}
        <div className="md:col-span-2 flex flex-col space-y-1.5">
          <label className="text-xs font-semibold text-slate-500">ชื่อรายวิชา (Course Name)</label>
          <input
            type="text"
            placeholder="ตัวอย่าง Introduction to Computing"
            value={courseName}
            onChange={(e) => setCourseName(e.target.value)}
            disabled={loading}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-55/40 text-slate-800 font-sans disabled:opacity-50"
          />
        </div>
      </div>

      <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="px-4 py-2 text-xs font-semibold text-slate-550 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-55"
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          disabled={loading || terms.length === 0}
          className="flex items-center space-x-1.5 px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-sm cursor-pointer disabled:opacity-55"
        >
          {loading ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>บันทึกรายวิชา</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
