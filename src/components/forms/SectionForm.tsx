import React, { useState, useEffect } from "react";
import { X, Check, Calculator } from "lucide-react";

export interface SectionFormPayload {
  sectionName: string;
  plannedSessions: number;
  maxPoints: number;
  scoringMode: "plannedBased";
}

interface SectionFormProps {
  initialValues?: SectionFormPayload;
  onSubmit: (data: SectionFormPayload) => Promise<void>;
  onCancel: () => void;
  loading: boolean;
}

export const SectionForm: React.FC<SectionFormProps> = ({
  initialValues,
  onSubmit,
  onCancel,
  loading,
}) => {
  const [sectionName, setSectionName] = useState(initialValues?.sectionName || "");
  const [plannedSessions, setPlannedSessions] = useState(
    initialValues?.plannedSessions ? String(initialValues.plannedSessions) : "14"
  );
  const [maxPoints, setMaxPoints] = useState(
    initialValues?.maxPoints ? String(initialValues.maxPoints) : "10"
  );
  const [scoringMode] = useState<"plannedBased">("plannedBased");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialValues) {
      setSectionName(initialValues.sectionName);
      setPlannedSessions(String(initialValues.plannedSessions));
      setMaxPoints(String(initialValues.maxPoints));
    }
  }, [initialValues]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const nameTrimmed = sectionName.trim();
    if (!nameTrimmed) {
      setErrorMsg("กรุณากรอกรหัสกลุ่มเรียน (Section)");
      return;
    }

    const sessionsNum = parseInt(plannedSessions, 10);
    if (isNaN(sessionsNum) || sessionsNum <= 0) {
      setErrorMsg("จำนวนครั้งที่วางแผนสอนพึงระบุมากกว่า 0 ครั้ง");
      return;
    }

    const pointsNum = parseFloat(maxPoints);
    if (isNaN(pointsNum) || pointsNum <= 0) {
      setErrorMsg("คะแนนรวมสิทธิ์พึงมากกว่า 0");
      return;
    }

    try {
      await onSubmit({
        sectionName: nameTrimmed,
        plannedSessions: sessionsNum,
        maxPoints: pointsNum,
        scoringMode,
      });
    } catch (err: any) {
      setErrorMsg(err.message || "เกิดข้อผิดพลาดในการบันทึกกลุ่มเรียน");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-2xl border border-slate-200">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="font-sans font-bold text-slate-1000 text-sm">
          {initialValues ? "แก้ไขข้อมูลกลุ่มเรียน (Section)" : "เพิ่มกลุ่มเรียน (Section)"}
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
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-semibold font-sans">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Section Name */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-xs font-semibold text-slate-500">ชื่อกลุ่มเรียน (e.g. 101, 102, 201)</label>
          <input
            type="text"
            placeholder="กลุ่มเรียน"
            value={sectionName}
            onChange={(e) => setSectionName(e.target.value)}
            disabled={loading}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-55/40 text-slate-800 font-mono disabled:opacity-50"
          />
        </div>

        {/* Planned Sessions */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-xs font-semibold text-slate-500">จำนวนคาบเรียนที่วางแผนสอน (ครั้ง)</label>
          <input
            type="number"
            min={1}
            step={1}
            placeholder="ตัวอย่างเช่น 14"
            value={plannedSessions}
            onChange={(e) => setPlannedSessions(e.target.value)}
            disabled={loading}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-55/40 text-slate-800 font-mono disabled:opacity-50"
          />
        </div>

        {/* Max Points */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-xs font-semibold text-slate-500">คะแนนเต็มสูงสุดของการเช็คชื่อ (คะแนน)</label>
          <input
            type="number"
            min={0.1}
            step="any"
            placeholder="ตัวอย่าง เช่น 10 หรือ 5"
            value={maxPoints}
            onChange={(e) => setMaxPoints(e.target.value)}
            disabled={loading}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-55/40 text-slate-800 font-mono disabled:opacity-50"
          />
        </div>
      </div>

      {/* Formula & Calculation Mode Specs */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-2">
        <div className="flex items-center space-x-2 text-blue-800">
          <Calculator className="h-4.5 w-4.5" />
          <h4 className="font-sans font-bold text-xs">สูตรคำนวณคะแนนตามสัดส่วนการเข้าเรียน</h4>
        </div>
        <p className="text-[11px] font-mono font-medium text-blue-700/90 leading-relaxed bg-white/60 p-2.5 rounded-lg border border-blue-100/30">
          Scoring Mode: Planned-Based Attendance ({scoringMode})<br />
          โหมดคำนวณ: คะแนนสะสมคิดตามสัดส่วนที่เข้าเรียนจริง จากที่วางแผนสอนจริงทั้งหมด<br />
          <strong className="text-blue-900">สูตร: (จำนวนครั้งเข้าเรียนจริง / {plannedSessions || "plannedSessions"}) * {maxPoints || "maxPoints"}</strong>
        </p>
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
              <span>บันทึกข้อมูลด่านข้อมูล</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
