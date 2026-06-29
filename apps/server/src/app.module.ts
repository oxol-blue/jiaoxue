import { Module } from "@nestjs/common";
import { AssetsModule } from "./assets/assets.module";
import { AuthModule } from "./auth/auth.module";
import { CoursesModule } from "./courses/courses.module";
import { PrismaModule } from "./prisma/prisma.module";
import { SubmissionsModule } from "./submissions/submissions.module";
import { TasksModule } from "./tasks/tasks.module";

@Module({
  imports: [PrismaModule, AuthModule, CoursesModule, TasksModule, SubmissionsModule, AssetsModule]
})
export class AppModule {}

