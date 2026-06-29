import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth";
import LoginView from "../views/LoginView.vue";
import CourseView from "../views/CourseView.vue";
import TaskListView from "../views/TaskListView.vue";
import TaskRunView from "../views/TaskRunView.vue";
import TeacherDashboardView from "../views/TeacherDashboardView.vue";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/login", component: LoginView },
    { path: "/", component: CourseView },
    { path: "/courses/:courseId/tasks", component: TaskListView },
    { path: "/tasks/:taskId", component: TaskRunView },
    { path: "/teacher", component: TeacherDashboardView }
  ]
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  auth.restore();
  if (to.path !== "/login" && !auth.token) {
    return "/login";
  }
  if (to.path === "/login" && auth.token) {
    return "/";
  }
});

