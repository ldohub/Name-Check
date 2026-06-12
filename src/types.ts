import { FieldValue } from "firebase/firestore";

export type UserRole = "teacher" | "student" | "blocked";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  role: UserRole;
  domain: string;
  isActive: boolean;
  createdAt: FieldValue | Date | string;
  lastLoginAt: FieldValue | Date | string;
}

export interface TeacherStats {
  totalCourses: number;
  totalSections: number;
  activeSessions: number;
}

export interface StudentStats {
  registeredCourses: number;
  attendanceHistoryCount: number;
  overallAttendanceRate: number; // e.g., percentage 0-100
}
