import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { RequestUser } from "../auth/auth.types";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(user: RequestUser) {
    if (user.role === "teacher") {
      return this.prisma.course.findMany({
        where: { teacherId: user.id },
        include: { classGroups: true, tasks: true },
        orderBy: { createdAt: "desc" }
      });
    }

    const enrollments = await this.prisma.enrollment.findMany({
      where: { studentId: user.id },
      include: { course: { include: { tasks: { where: { status: "published" } } } }, classGroup: true }
    });
    return enrollments.map((item) => ({ ...item.course, classGroup: item.classGroup }));
  }

  async create(teacherId: number, dto: { name: string; description: string }) {
    return this.prisma.course.create({
      data: {
        name: dto.name,
        description: dto.description,
        teacherId,
        classGroups: { create: [{ name: "默认班级" }] }
      },
      include: { classGroups: true }
    });
  }

  async tasks(user: RequestUser, courseId: number) {
    await this.assertCanAccessCourse(user, courseId);
    return this.prisma.task.findMany({
      where: { courseId, ...(user.role === "student" ? { status: "published" } : {}) },
      orderBy: { createdAt: "desc" }
    });
  }

  async students(teacherId: number, courseId: number) {
    await this.assertTeacherOwnsCourse(teacherId, courseId);
    return this.prisma.enrollment.findMany({
      where: { courseId },
      include: { student: { select: { id: true, name: true, username: true, role: true } }, classGroup: true }
    });
  }

  async addStudent(teacherId: number, courseId: number, studentId: number, classGroupId: number) {
    await this.assertTeacherOwnsCourse(teacherId, courseId);
    return this.prisma.enrollment.upsert({
      where: { studentId_courseId: { studentId, courseId } },
      update: { classGroupId },
      create: { studentId, courseId, classGroupId }
    });
  }

  private async assertCanAccessCourse(user: RequestUser, courseId: number) {
    if (user.role === "teacher") {
      await this.assertTeacherOwnsCourse(user.id, courseId);
      return;
    }
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { studentId_courseId: { studentId: user.id, courseId } }
    });
    if (!enrollment) {
      throw new ForbiddenException("无法访问该课程");
    }
  }

  private async assertTeacherOwnsCourse(teacherId: number, courseId: number) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new NotFoundException("课程不存在");
    }
    if (course.teacherId !== teacherId) {
      throw new ForbiddenException("无法管理该课程");
    }
  }
}

