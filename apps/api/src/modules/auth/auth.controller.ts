import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { FirebaseAuthGuard } from "./firebase-auth.guard";
import { AuthService } from "./auth.service";
import { FirebaseClaimsService } from "./firebase-claims.service";
import type { FirebasePrincipal } from "../database/supabase.module";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { z } from "zod";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";

type AuthenticatedRequest = { user: FirebasePrincipal };
const profileBootstrapSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
});
type ProfileBootstrapInput = z.infer<typeof profileBootstrapSchema>;

@Controller("v1/auth")
@ApiTags("Authentication")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly firebaseClaims: FirebaseClaimsService,
  ) {}

  @Get("readiness")
  @ApiOperation({
    summary: "Check that Firebase Admin account setup is available",
  })
  async readiness() {
    await this.firebaseClaims.assertReady();
    return { ready: true };
  }

  /** Firebase owns account creation; this endpoint bootstraps the GoShop profile. */
  @Post("profile")
  @UseGuards(FirebaseAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Create or retrieve the caller's GoShop profile" })
  bootstrapProfile(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(profileBootstrapSchema))
    input: ProfileBootstrapInput,
  ) {
    return this.auth.bootstrapProfile(request.user, input?.fullName);
  }
}
