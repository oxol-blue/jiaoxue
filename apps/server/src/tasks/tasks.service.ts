import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { RequestUser } from "../auth/auth.types";
import { readJson, writeJson } from "../common/json";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(teacherId: number, dto: {
    title: string;
    type: string;
    mode: string;
    courseId: number;
    config: unknown;
    answer: unknown;
    scoreRule: unknown;
  }) {
    await this.assertTeacherOwnsCourse(teacherId, dto.courseId);
    return this.prisma.task.create({
      data: {
        title: dto.title,
        type: dto.type,
        mode: dto.mode,
        courseId: dto.courseId,
        configJson: writeJson(dto.config),
        answerJson: writeJson(dto.answer),
        scoreRuleJson: writeJson(dto.scoreRule)
      }
    });
  }

  async get(user: RequestUser, id: number) {
    const task = await this.prisma.task.findUnique({ where: { id }, include: { course: true } });
    if (!task) {
      throw new NotFoundException("任务不存在");
    }
    if (user.role === "teacher") {
      await this.assertTeacherOwnsCourse(user.id, task.courseId);
    } else {
      const enrollment = await this.prisma.enrollment.findUnique({
        where: { studentId_courseId: { studentId: user.id, courseId: task.courseId } }
      });
      if (!enrollment || task.status !== "published") {
        throw new ForbiddenException("无法访问该任务");
      }
    }

    return {
      ...task,
      config: readJson(task.configJson, {}),
      answer: user.role === "teacher" ? readJson(task.answerJson, {}) : undefined,
      scoreRule: user.role === "teacher" ? readJson(task.scoreRuleJson, {}) : undefined
    };
  }

  async publish(teacherId: number, id: number) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) {
      throw new NotFoundException("任务不存在");
    }
    await this.assertTeacherOwnsCourse(teacherId, task.courseId);
    return this.prisma.task.update({ where: { id }, data: { status: "published" } });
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

