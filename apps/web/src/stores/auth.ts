import { defineStore } from "pinia";
import { api } from "../services/api";

export interface User {
  id: number;
  name: string;
  role: "teacher" | "student";
  username: string;
}

export const useAuthStore = defineStore("auth", {
  state: () => ({
    token: "",
    user: undefined as User | undefined
  }),
  actions: {
    restore() {
      if (!this.token) {
        this.token = localStorage.getItem("token") || "";
        const raw = localStorage.getItem("user");
        this.user = raw ? JSON.parse(raw) : undefined;
      }
    },
    async login(username: string, password: string) {
      const result = await api<{ token: string; user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password })
      });
      this.token = result.token;
      this.user = result.user;
      localStorage.setItem("token", result.token);
      localStorage.setItem("user", JSON.stringify(result.user));
    },
    logout() {
      this.token = "";
      this.user = undefined;
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
  }
});

