import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { RequestUser } from "../auth/auth.types";
import { readJson, writeJson } from "../common/json";
import { PrismaService } from "../prisma/prisma.service";
import { ScoringService } from "../tasks/scoring.service";

@Injectable()
export class SubmissionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scoringService: ScoringService
  ) {}

  async submit(studentId: number, taskId: number, state: unknown) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task || task.status !== "published") {
      throw new NotFoundException("任务不存在或未发布");
    }

    const enrollment = await this.prisma.enrollment.findUnique({
      where: { studentId_courseId: { studentId, courseId: task.courseId } }
    });
    if (!enrollment) {
      throw new ForbiddenException("无法提交该任务");
    }

    const result = this.scoringService.score(task.type, readJson(task.answerJson, {}), state);
    return this.prisma.submission.create({
      data: {
        taskId,
        studentId,
        stateJson: writeJson(state),
        score: result.score,
        feedbackJson: writeJson(result.feedback)
      }
    });
  }

  async list(teacherId: number, taskId: number) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId }, include: { course: true } });
    if (!task) {
      throw new NotFoundException("任务不存在");
    }
    if (task.course.teacherId !== teacherId) {
      throw new ForbiddenException("无法查看该任务提交");
    }
    const submissions = await this.prisma.submission.findMany({
      where: { taskId },
      include: { student: { select: { id: true, name: true, username: true } } },
      orderBy: { submittedAt: "desc" }
    });
    return submissions.map((submission) => ({
      ...submission,
      state: readJson(submission.stateJson, {}),
      feedback: readJson(submission.feedbackJson, [])
    }));
  }

  async get(user: RequestUser, id: number) {
    const submission = await this.prisma.submission.findUnique({
      where: { id },
      include: { task: { include: { course: true } }, student: { select: { id: true, name: true, username: true } } }
    });
    if (!submission) {
      throw new NotFoundException("提交不存在");
    }
    if (user.role === "teacher" && submission.task.course.teacherId !== user.id) {
      throw new ForbiddenException("无法查看该提交");
    }
    if (user.role === "student" && submission.studentId !== user.id) {
      throw new ForbiddenException("无法查看该提交");
    }
    return {
      ...submission,
      state: readJson(submission.stateJson, {}),
      feedback: readJson(submission.feedbackJson, [])
    };
  }
}

