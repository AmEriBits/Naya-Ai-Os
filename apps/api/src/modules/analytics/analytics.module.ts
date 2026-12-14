import { Controller, Get, Module, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { FirebaseAuthGuard } from "../auth/firebase-auth.guard";
import { AuthModule } from "../auth/auth.module";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";

type AuthRequest = { user: FirebasePrincipal };

@Controller("v1/analytics")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Household Analytics")
@ApiBearerAuth()
export class AnalyticsController {
  constructor(private readonly supabase: SupabaseService) {}

  @Get()
  async getAnalytics(@Req() req: AuthRequest) {
    await this.supabase.bootstrapProfile(req.user);
    return this.supabase.request("rpc/household_dashboard_summary", req.user, {
      method: "POST",
      body: "{}",
    });
  }
}

@Module({ imports: [AuthModule], controllers: [AnalyticsController] })
export class AnalyticsModule {}
