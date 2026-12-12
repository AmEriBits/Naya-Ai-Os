import { Controller, Get, Module, Req, UseGuards } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

type AuthenticatedRequest = {
  user: {
    userId: string;
    role: "HOUSEHOLD" | "VENDOR" | "ADMIN";
  };
};

@Controller("v1/me")
export class IdentityController {
  @Get()
  @UseGuards(JwtAuthGuard)
  getIdentity(@Req() request: AuthenticatedRequest) {
    return request.user;
  }
}

@Module({
  imports: [AuthModule],
  controllers: [IdentityController],
})
export class IdentityModule {}
