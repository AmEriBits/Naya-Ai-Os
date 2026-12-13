import { Controller, Get, Module, Req, UseGuards } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { FirebaseAuthGuard } from "../auth/firebase-auth.guard";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";

type AuthenticatedRequest = { user: FirebasePrincipal };

@Controller("v1/me")
@ApiTags("Identity")
export class IdentityController {
  constructor(private readonly supabase: SupabaseService) {}

  @Get()
  @UseGuards(FirebaseAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Read the caller's profile and workspaces" })
  async getIdentity(@Req() request: AuthenticatedRequest) {
    const profileId = await this.supabase.bootstrapProfile(request.user);
    const [profiles, households, vendorProfiles] = await Promise.all([
      this.supabase.request(
        `profiles?user_id=eq.${encodeURIComponent(profileId)}&select=user_id,email,full_name,phone,created_at&limit=1`,
        request.user,
      ),
      this.supabase.request(
        "household_members?select=household_id,role,households(household_id,name,service_area,family_size)&limit=1",
        request.user,
      ),
      this.supabase.request(
        "agent_profiles?select=agent_id,business_name,verification_status,service_area&limit=1",
        request.user,
      ),
    ]);
    return {
      profile: (profiles as unknown[])[0] ?? { user_id: profileId },
      households,
      vendorProfiles,
    };
  }
}

@Module({
  imports: [AuthModule],
  controllers: [IdentityController],
})
export class IdentityModule {}
