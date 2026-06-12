import React, { useState, useEffect } from "react";
import { X, Check } from "lucide-react";

export interface TermFormPayload {
  academicYear: string;
  semester: string;
  isActive: boolean;
}

interface TermFormProps {
  initialValues?: TermFormPayload;
  onSubmit: (data: TermFormPayload) => Promise<void>;
  onCancel: () => void;
  loading: boolean;
}

export const TermForm: React.FC<TermFormProps> = ({
  initialValues,
  onSubmit,
  onCancel,
  loading,
}) => {
  const [academicYear, setAcademicYear] = useState(initialValues?.academicYear || "");
  const [semester, setSemester] = useState(initialValues?.semester || "1");
  const [isActive, setIsActive] = useState(initialValues?.isActive ?? true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialValues) {
      setAcademicYear(initialValues.academicYear);
      setSemester(initialValues.semester);
      setIsActive(initialValues.isActive);
    }
  }, [initialValues]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const yearTrimmed = academicYear.trim();
    if (!yearTrimmed) {
      setErrorMsg("กรุณากรอกปีการศึกษา");
      return;
    }
    
    // year must be 4 digits numeric
    if (!/^\d{4}$/.test(yearTrimmed)) {
      setErrorMsg("ปีการศึกษา ต้องเป็นตัวเลข 4 หลัก (เช่น 2568)");
      return;
    }

    if (!semester) {
      setErrorMsg("กรุณาเลือกภาคเรียน");
      return;
    }

    try {
      await onSubmit({
        academicYear: yearTrimmed,
        semester,
        isActive,
      });
    } catch (err: any) {
      setErrorMsg(err.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูล");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 bg-white p-6 rounded-2xl border border-slate-200">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="font-sans font-bold text-slate-950 text-sm">
          {initialValues ? "แก้ไขปีการศึกษา / ภาคเรียน" : "เพิ่มปีการศึกษา / ภาคเรียน"}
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
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Academic Year */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-xs font-semibold text-slate-500">ปีการศึกษา (พ.ศ.)</label>
          <input
            type="text"
            placeholder="ตัวอย่างเช่น 2568"
            maxLength={4}
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            disabled={loading}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-55/40 text-slate-800 font-mono disabled:opacity-50"
          />
        </div>

        {/* Semester selector */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-xs font-semibold text-slate-500">ภาคเรียน (Semester)</label>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            disabled={loading}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-55/40 text-slate-800 disabled:opacity-50"
          >
            <option value="1">ภาคเรียนที่ 1</option>
            <option value="2">ภาคเรียนที่ 2</option>
            <option value="Summer">ภาคฤดูร้อน (Summer)</option>
          </select>
        </div>
      </div>

      {/* Checkbox for isActive status */}
      <div className="flex items-center space-x-3 bg-slate-50 border border-slate-100 p-3 rounded-xl">
        <input
          id="term-is-active-checkbox"
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          disabled={loading}
          className="h-4.5 w-4.5 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
        />
        <label htmlFor="term-is-active-checkbox" className="text-xs font-semibold text-slate-700 cursor-pointer">
          ตั้งค่าเป็นภาคเรียนที่มีผลงานใช้งานอยู่ (Active Term)
        </label>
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
          disabled={loading}
          className="flex items-center space-x-1.5 px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-sm cursor-pointer disabled:opacity-55"
        >
          {loading ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>บันทึกข้อมูล</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
