import {
  Body,
  Controller,
  Get,
  Module,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { z } from "zod";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { FirebaseAuthGuard } from "../auth/firebase-auth.guard";
import { AuthModule } from "../auth/auth.module";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";

type AuthRequest = { user: FirebasePrincipal };
const householdSchema = z.object({
  name: z.string().trim().min(2).max(120),
  address: z.string().trim().min(3).max(300),
  serviceArea: z.string().trim().min(2).max(120),
  familySize: z.number().int().min(1).max(30),
});

@Controller("v1/households")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Households")
@ApiBearerAuth()
export class HouseholdController {
  constructor(private readonly supabase: SupabaseService) {}

  @Get()
  async list(@Req() req: AuthRequest) {
    await this.supabase.bootstrapProfile(req.user);
    return this.supabase.request(
      "household_members?select=membership_id,role,can_approve_spending,joined_at,households(household_id,name,delivery_address,service_area,family_size,created_at)&order=joined_at.asc",
      req.user,
    );
  }

  @Post()
  async create(
    @Body(new ZodValidationPipe(householdSchema))
    body: z.infer<typeof householdSchema>,
    @Req() req: AuthRequest,
  ) {
    await this.supabase.bootstrapProfile(req.user);
    const existing = await this.supabase.request<
      { households?: Record<string, unknown> | null }[]
    >(
      "household_members?select=households(household_id,name,delivery_address,service_area,family_size,created_at)&order=joined_at.asc&limit=1",
      req.user,
    );
    if (existing[0]?.households) return existing[0].households;
    const householdId = await this.supabase.request<string>(
      "rpc/create_household",
      req.user,
      {
        method: "POST",
        body: JSON.stringify({
          p_name: body.name,
          p_address: body.address,
          p_service_area: body.serviceArea,
          p_family_size: body.familySize,
        }),
      },
    );
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      `households?household_id=eq.${encodeURIComponent(householdId)}&select=household_id,name,delivery_address,service_area,family_size,created_at&limit=1`,
      req.user,
    );
    return rows[0] ?? { household_id: householdId };
  }
}

@Module({ imports: [AuthModule], controllers: [HouseholdController] })
export class HouseholdModule {}
