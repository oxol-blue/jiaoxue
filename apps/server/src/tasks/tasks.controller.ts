import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { CurrentUser } from "../auth/current-user.decorator";
import { RequestUser } from "../auth/auth.types";
import { Roles } from "../auth/roles.guard";
import { TasksService } from "./tasks.service";

class CreateTaskDto {
  title!: string;
  type!: "assembly" | "network";
  mode!: "practice" | "exam";
  courseId!: number;
  config!: unknown;
  answer!: unknown;
  scoreRule!: unknown;
}

@Controller("tasks")
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @Roles("teacher")
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateTaskDto) {
    return this.tasksService.create(user.id, dto);
  }

  @Get(":id")
  get(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.tasksService.get(user, Number(id));
  }

  @Post(":id/publish")
  @Roles("teacher")
  publish(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.tasksService.publish(user.id, Number(id));
  }
}

