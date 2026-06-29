import { CanActivate, ExecutionContext, Injectable, SetMetadata, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PrismaService } from "../prisma/prisma.service";

export const IS_PUBLIC_KEY = "isPublic";
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ headers: Record<string, string>; user?: unknown }>();
    const header = request.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new UnauthorizedException("请先登录");
    }

    const token = header.slice("Bearer ".length);
    const id = Number(Buffer.from(token, "base64url").toString("utf8"));
    if (!Number.isInteger(id)) {
      throw new UnauthorizedException("登录状态无效");
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, role: true, username: true }
    });
    if (!user) {
      throw new UnauthorizedException("用户不存在");
    }

    request.user = user;
    return true;
  }
}
