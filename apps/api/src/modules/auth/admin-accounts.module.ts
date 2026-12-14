import {
  Body,
  Controller,
  Get,
  Logger,
  Module,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  BadRequestException,
  ForbiddenException,
} from "@nestjs/common";
import { z } from "zod";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import type { FirebasePrincipal } from "../database/supabase.module";
import { AuthModule } from "./auth.module";
import { AdminGuard } from "./admin.guard";
import { FirebaseAuthGuard } from "./firebase-auth.guard";
import { FirebaseClaimsService } from "./firebase-claims.service";

type AdminRequest = { user: FirebasePrincipal };
const disableSchema = z.object({ disabled: z.boolean() });

@Controller("v1/admin/accounts")
@UseGuards(FirebaseAuthGuard, AdminGuard)
@ApiTags("Admin accounts")
@ApiBearerAuth()
class AdminAccountsController {
  private readonly logger = new Logger(AdminAccountsController.name);

  constructor(private readonly firebase: FirebaseClaimsService) {}

  @Get()
  list(@Query("pageToken") pageToken?: string) {
    return this.firebase.listAccounts(pageToken);
  }

  @Patch(":uid/status")
  async setStatus(
    @Param("uid") uid: string,
    @Body(new ZodValidationPipe(disableSchema))
    body: z.infer<typeof disableSchema>,
    @Req() request: AdminRequest,
  ) {
    this.assertUid(uid);
    if (uid === request.user.uid && body.disabled) {
      throw new BadRequestException(
        "You cannot disable the admin account you are using",
      );
    }
    try {
      const account = await this.firebase.setAccountDisabled(
        uid,
        body.disabled,
      );
      this.logger.warn(
        `Admin ${request.user.uid} ${body.disabled ? "disabled" : "restored"} Firebase account ${uid}`,
      );
      return account;
    } catch {
      throw new BadRequestException("Could not update this Firebase account");
    }
  }

  @Post(":uid/revoke-sessions")
  async revokeSessions(
    @Param("uid") uid: string,
    @Req() request: AdminRequest,
  ) {
    this.assertUid(uid);
    if (uid === request.user.uid) {
      throw new ForbiddenException(
        "You cannot revoke the admin session you are using",
      );
    }
    try {
      const result = await this.firebase.revokeAccountSessions(uid);
      this.logger.warn(
        `Admin ${request.user.uid} revoked sessions for Firebase account ${uid}`,
      );
      return result;
    } catch {
      throw new BadRequestException(
        "Could not revoke sessions for this Firebase account",
      );
    }
  }

  private assertUid(uid: string) {
    if (!/^[A-Za-z0-9:_-]{1,128}$/.test(uid))
      throw new BadRequestException("Invalid Firebase account id");
  }
}

@Module({
  imports: [AuthModule],
  controllers: [AdminAccountsController],
})
export class AdminAccountsModule {}
