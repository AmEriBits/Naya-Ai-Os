import { Body, Controller, Post } from "@nestjs/common";
import { loginSchema, refreshSchema } from "@naya/validation";
import type { LoginInput, RefreshInput } from "@naya/validation";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { AuthService } from "./auth.service";

@Controller("v1/auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("login")
  login(
    @Body(new ZodValidationPipe(loginSchema))
    input: LoginInput,
  ) {
    return this.auth.login(input);
  }

  @Post("refresh")
  refresh(
    @Body(new ZodValidationPipe(refreshSchema))
    input: RefreshInput,
  ) {
    return this.auth.refresh(input.refreshToken);
  }

  @Post("logout")
  logout(
    @Body(new ZodValidationPipe(refreshSchema))
    input: RefreshInput,
  ) {
    return this.auth.logout(input.refreshToken);
  }
}
