import { Injectable, UnauthorizedException } from "@nestjs/common";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(username: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException("用户名或密码错误");
    }

    const token = Buffer.from(String(user.id)).toString("base64url");
    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        username: user.username
      }
    };
  }
}

