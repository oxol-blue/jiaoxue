export type UserRole = "teacher" | "student";
export type TaskType = "assembly" | "network";
export type TaskMode = "practice" | "exam";

export interface SessionUser {
  id: number;
  name: string;
  role: UserRole;
  username: string;
}

export interface FeedbackItem {
  level: "success" | "warning" | "error";
  message: string;
}

export interface ScoreResult {
  score: number;
  feedback: FeedbackItem[];
}

