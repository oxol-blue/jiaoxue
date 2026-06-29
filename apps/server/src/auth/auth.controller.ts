import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { Public } from "./auth.guard";
import { AuthService } from "./auth.service";

class LoginDto {
  username!: string;
  password!: string;
}

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("login")
  @Public()
  @UseGuards()
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.username, dto.password);
  }
}
