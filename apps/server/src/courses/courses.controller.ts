import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { CurrentUser } from "../auth/current-user.decorator";
import { RequestUser } from "../auth/auth.types";
import { Roles } from "../auth/roles.guard";
import { CoursesService } from "./courses.service";

class CreateCourseDto {
  name!: string;
  description!: string;
}

class AddStudentDto {
  studentId!: number;
  classGroupId!: number;
}

@Controller("courses")
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.coursesService.listForUser(user);
  }

  @Post()
  @Roles("teacher")
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateCourseDto) {
    return this.coursesService.create(user.id, dto);
  }

  @Get(":id/tasks")
  tasks(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.coursesService.tasks(user, Number(id));
  }

  @Get(":id/students")
  @Roles("teacher")
  students(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.coursesService.students(user.id, Number(id));
  }

  @Post(":id/students")
  @Roles("teacher")
  addStudent(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: AddStudentDto) {
    return this.coursesService.addStudent(user.id, Number(id), dto.studentId, dto.classGroupId);
  }
}

