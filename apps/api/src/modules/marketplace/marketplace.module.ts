import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { z } from "zod";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { FirebaseAuthGuard } from "../auth/firebase-auth.guard";
import { AdminGuard } from "../auth/admin.guard";
import { AuthModule } from "../auth/auth.module";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";

type AuthRequest = { user: FirebasePrincipal };
const branchSchema = z.object({
  name: z.string().trim().min(2).max(120),
  address: z.string().trim().min(3).max(300),
  serviceArea: z.string().trim().min(2).max(120),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});
const branchPatchSchema = branchSchema
  .partial()
  .extend({ isActive: z.boolean().optional() })
  .refine((body) => Object.keys(body).length > 0);
const reconciliationSchema = z.object({
  periodStart: z.iso.date(),
  periodEnd: z.iso.date(),
  sourceFileHash: z
    .string()
    .regex(/^[a-f0-9]{64}$/i)
    .optional(),
});
const reconciliationItemsSchema = z.object({
  items: z
    .array(
      z
        .object({
          settlementId: z.string().uuid().optional(),
          providerReference: z.string().trim().max(160).optional(),
          expectedAmount: z.number().nonnegative().optional(),
          actualAmount: z.number().nonnegative().optional(),
          currency: z
            .string()
            .regex(/^[A-Z]{3}$/)
            .default("NGN"),
          status: z.enum([
            "matched",
            "missing_from_provider",
            "missing_from_goshop",
            "amount_mismatch",
            "currency_mismatch",
          ]),
          note: z.string().trim().max(1000).optional(),
        })
        .refine(
          (row) =>
            row.expectedAmount !== undefined || row.actualAmount !== undefined,
        ),
    )
    .min(1)
    .max(500),
});

@Controller("v1/merchants")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Marketplace")
@ApiBearerAuth()
class MerchantsController {
  constructor(private readonly supabase: SupabaseService) {}

  @Get()
  async list(@Req() req: AuthRequest) {
    await this.supabase.bootstrapProfile(req.user);
    return this.supabase.request(
      "agent_profiles?select=agent_id,business_name,agent_type,service_area,rating_average,available&verification_status=eq.verified&available=eq.true&order=business_name.asc&limit=100",
      req.user,
    );
  }

  @Get(":id/branches")
  async branches(@Param("id") id: string, @Req() req: AuthRequest) {
    await this.supabase.bootstrapProfile(req.user);
    return this.supabase.request(
      `merchant_branches?agent_id=eq.${encodeURIComponent(id)}&select=branch_id,agent_id,name,address,service_area,latitude,longitude&is_active=eq.true&order=name.asc`,
      req.user,
    );
  }

  @Post(":id/branches")
  async createBranch(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(branchSchema))
    body: z.infer<typeof branchSchema>,
    @Req() req: AuthRequest,
  ) {
    await this.supabase.bootstrapProfile(req.user);
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      "merchant_branches?select=branch_id,agent_id,name,address,service_area,latitude,longitude,is_active,created_at",
      req.user,
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          agent_id: id,
          name: body.name,
          address: body.address,
          service_area: body.serviceArea,
          latitude: body.latitude,
          longitude: body.longitude,
        }),
      },
    );
    return rows[0];
  }

  @Patch(":id/branches/:branchId")
  async updateBranch(
    @Param("id") agentId: string,
    @Param("branchId") branchId: string,
    @Body(new ZodValidationPipe(branchPatchSchema))
    body: z.infer<typeof branchPatchSchema>,
    @Req() req: AuthRequest,
  ) {
    await this.supabase.bootstrapProfile(req.user);
    const payload = {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.address !== undefined ? { address: body.address } : {}),
      ...(body.serviceArea !== undefined
        ? { service_area: body.serviceArea }
        : {}),
      ...(body.latitude !== undefined ? { latitude: body.latitude } : {}),
      ...(body.longitude !== undefined ? { longitude: body.longitude } : {}),
      ...(body.isActive !== undefined ? { is_active: body.isActive } : {}),
    };
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      `merchant_branches?branch_id=eq.${encodeURIComponent(branchId)}&agent_id=eq.${encodeURIComponent(agentId)}&select=branch_id,agent_id,name,address,service_area,latitude,longitude,is_active,created_at`,
      req.user,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(payload),
      },
    );
    if (!rows[0])
      throw new NotFoundException(
        "Branch not found or this vendor cannot manage it",
      );
    return rows[0];
  }
}

@Controller("v1/settlements")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Settlements")
@ApiBearerAuth()
class SettlementsController {
  constructor(private readonly supabase: SupabaseService) {}

  @Get()
  async list(@Req() req: AuthRequest) {
    await this.supabase.bootstrapProfile(req.user);
    return this.supabase.request(
      "settlements?select=settlement_id,amount,currency,status,provider,provider_reference,period_start,period_end,created_at,settled_at,settlement_items(settlement_item_id,payout_id,amount,currency)&order=created_at.desc&limit=100",
      req.user,
    );
  }
}

@Controller("v1/admin/settlement-reconciliations")
@UseGuards(FirebaseAuthGuard, AdminGuard)
@ApiTags("Settlement Reconciliation")
@ApiBearerAuth()
class SettlementReconciliationController {
  constructor(private readonly supabase: SupabaseService) {}

  @Get()
  async list(@Req() req: AuthRequest) {
    await this.supabase.bootstrapProfile(req.user);
    return this.supabase.request(
      "settlement_reconciliation_runs?select=reconciliation_run_id,provider,period_start,period_end,status,source_file_hash,created_at,completed_at,settlement_reconciliation_items(reconciliation_item_id,provider_reference,expected_amount,actual_amount,currency,status,note)&order=created_at.desc&limit=100",
      req.user,
    );
  }

  @Post()
  async create(
    @Body(new ZodValidationPipe(reconciliationSchema))
    body: z.infer<typeof reconciliationSchema>,
    @Req() req: AuthRequest,
  ) {
    if (body.periodEnd < body.periodStart)
      throw new BadRequestException(
        "Period end must be on or after period start",
      );
    const userId = await this.supabase.bootstrapProfile(req.user);
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      "settlement_reconciliation_runs?select=reconciliation_run_id,provider,period_start,period_end,status,created_at",
      req.user,
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          period_start: body.periodStart,
          period_end: body.periodEnd,
          source_file_hash: body.sourceFileHash,
          created_by_user_id: userId,
        }),
      },
    );
    if (!rows[0])
      throw new BadRequestException(
        "Settlement reconciliation could not be created",
      );
    return rows[0];
  }

  @Post(":id/items")
  async addItems(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(reconciliationItemsSchema))
    body: z.infer<typeof reconciliationItemsSchema>,
    @Req() req: AuthRequest,
  ) {
    if (!z.string().uuid().safeParse(id).success)
      throw new NotFoundException("Reconciliation run not found");
    await this.supabase.bootstrapProfile(req.user);
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      "settlement_reconciliation_items?select=reconciliation_item_id,reconciliation_run_id,provider_reference,expected_amount,actual_amount,currency,status",
      req.user,
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(
          body.items.map((item) => ({
            reconciliation_run_id: id,
            settlement_id: item.settlementId,
            provider_reference: item.providerReference,
            expected_amount: item.expectedAmount,
            actual_amount: item.actualAmount,
            currency: item.currency,
            status: item.status,
            note: item.note,
          })),
        ),
      },
    );
    return { items: rows };
  }

  @Patch(":id/complete")
  async complete(@Param("id") id: string, @Req() req: AuthRequest) {
    if (!z.string().uuid().safeParse(id).success)
      throw new NotFoundException("Reconciliation run not found");
    await this.supabase.bootstrapProfile(req.user);
    const rows = await this.supabase.request<{ status: string }[]>(
      `settlement_reconciliation_items?reconciliation_run_id=eq.${encodeURIComponent(id)}&select=status`,
      req.user,
    );
    if (!rows.length)
      throw new BadRequestException(
        "Add reconciliation rows before completing this run",
      );
    const status = rows.every((row) => row.status === "matched")
      ? "matched"
      : "differences_found";
    const updated = await this.supabase.request<Record<string, unknown>[]>(
      `settlement_reconciliation_runs?reconciliation_run_id=eq.${encodeURIComponent(id)}&select=reconciliation_run_id,status,completed_at`,
      req.user,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          status,
          completed_at: new Date().toISOString(),
        }),
      },
    );
    if (!updated[0])
      throw new NotFoundException("Reconciliation run not found");
    return updated[0];
  }
}

@Module({
  imports: [AuthModule],
  controllers: [
    MerchantsController,
    SettlementsController,
    SettlementReconciliationController,
  ],
})
export class MarketplaceModule {}
