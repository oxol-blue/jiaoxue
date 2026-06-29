export type UserRole = "teacher" | "student";

export interface RequestUser {
  id: number;
  name: string;
  role: UserRole;
  username: string;
}

