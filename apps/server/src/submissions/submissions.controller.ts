import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { CurrentUser } from "../auth/current-user.decorator";
import { RequestUser } from "../auth/auth.types";
import { Roles } from "../auth/roles.guard";
import { SubmissionsService } from "./submissions.service";

class SubmitDto {
  state!: unknown;
}

@Controller()
export class SubmissionsController {
  constructor(private readonly submissionsService: SubmissionsService) {}

  @Post("tasks/:taskId/submissions")
  submit(@CurrentUser() user: RequestUser, @Param("taskId") taskId: string, @Body() dto: SubmitDto) {
    return this.submissionsService.submit(user.id, Number(taskId), dto.state);
  }

  @Get("tasks/:taskId/submissions")
  @Roles("teacher")
  list(@CurrentUser() user: RequestUser, @Param("taskId") taskId: string) {
    return this.submissionsService.list(user.id, Number(taskId));
  }

  @Get("submissions/:id")
  get(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.submissionsService.get(user, Number(id));
  }
}
