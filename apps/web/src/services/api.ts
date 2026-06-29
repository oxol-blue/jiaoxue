export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("token");
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "请求失败");
  }
  return response.json() as Promise<T>;
}

export interface Course {
  id: number;
  name: string;
  description: string;
  tasks?: TaskSummary[];
}

export interface TaskSummary {
  id: number;
  title: string;
  type: "assembly" | "network";
  mode: "practice" | "exam";
  status: string;
  courseId: number;
}

export interface TaskDetail extends TaskSummary {
  config: Record<string, unknown>;
  answer?: Record<string, unknown>;
}

export interface Asset {
  id: number;
  type: "assembly" | "network";
  name: string;
  category: string;
  meta: { kind: string; color: string };
}

export interface FeedbackItem {
  level: "success" | "warning" | "error";
  message: string;
}

export interface AssemblyStatePayload {
  parts: Array<{ id: string; kind: string; slot?: string }>;
  connections: Array<{ from: string; to: string }>;
  installOrder?: string[];
  tutorialMode?: boolean;
  durationMs?: number;
}

export interface Submission {
  id: number;
  taskId: number;
  studentId: number;
  score: number;
  submittedAt: string;
  feedback?: FeedbackItem[];
  feedbackJson?: string;
  student?: { id: number; name: string; username: string };
}

