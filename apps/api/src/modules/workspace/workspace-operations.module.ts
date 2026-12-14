import {
  Body,
  BadRequestException,
  Controller,
  Module,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { z } from "zod";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { AuthModule } from "../auth/auth.module";
import { FirebaseAuthGuard } from "../auth/firebase-auth.guard";
import { AdminGuard } from "../auth/admin.guard";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";

type AuthRequest = { user: FirebasePrincipal };
const uuidSchema = z.string().uuid();
const vendorSchema = z.object({
  contactName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(5).max(32),
  businessName: z.string().trim().min(2).max(160),
  agentType: z.string().trim().min(2).max(80),
  serviceArea: z.string().trim().min(2).max(120),
});
const requestSchema = z.object({
  title: z.string().trim().min(1).max(240),
  budgetLimit: z.number().positive().nullable(),
  rawInput: z.string().trim().min(1).max(4000),
  aiParseNote: z.string().max(1000).nullable(),
  items: z
    .array(
      z.object({
        item_name: z.string().trim().min(1).max(160),
        quantity: z.number().positive().max(100000),
        unit: z.string().trim().min(1).max(32),
        preferred_brand: z.string().max(100).nullable(),
        substitution_allowed: z.boolean(),
      }),
    )
    .min(1)
    .max(100),
});
const quoteSchema = z.object({
  items: z
    .array(
      z.object({
        request_item_id: uuidSchema,
        unit_price: z.number().nonnegative(),
        availability: z.enum(["available", "unavailable"]),
      }),
    )
    .min(1)
    .max(100),
  etaMinutes: z.number().int().min(5).max(1440),
  note: z.string().max(500).nullable(),
});
const reasonSchema = z.object({ reason: z.string().trim().min(2).max(240) });
const paymentMethodSchema = z.object({
  method: z.enum([
    "goshop_pay_now",
    "goshop_flex_month_end",
    "goshop_group_buying",
  ]),
});
const statusSchema = z.object({
  status: z.enum([
    "shopping",
    "ready_for_handoff",
    "out_for_delivery",
    "delivered",
  ]),
  note: z.string().max(500).nullable().optional(),
});
const basketSchema = z.object({
  items: z
    .array(
      z.object({
        request_item_id: uuidSchema.nullable().optional(),
        item_name: z.string().trim().min(1).max(160),
        quantity: z.number().positive(),
        unit: z.string().trim().min(1).max(32),
        unit_price: z.number().nonnegative(),
        availability: z.enum(["available", "unavailable"]),
        proposed_substitution: z.string().max(160).nullable().optional(),
      }),
    )
    .min(1)
    .max(100),
  reason: z.string().trim().min(5).max(500),
});
const decisionSchema = z.object({ approve: z.boolean() });
const deliverySchema = z.object({
  issue: z.string().trim().max(1000).nullable().optional(),
});
const verificationSchema = z.object({
  status: z.enum(["verified", "rejected", "suspended"]),
});
const resolutionSchema = z.object({
  resolution: z.string().trim().min(5).max(2000),
});

@Controller("v1")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Workspace operations")
@ApiBearerAuth()
export class WorkspaceOperationsController {
  constructor(private readonly supabase: SupabaseService) {}

  @Post("vendors/application")
  async applyVendor(
    @Body(new ZodValidationPipe(vendorSchema))
    body: z.infer<typeof vendorSchema>,
    @Req() req: AuthRequest,
  ) {
    const profileId = await this.supabase.request<string>(
      "rpc/current_profile_id",
      req.user,
      { method: "POST", body: "{}" },
    );
    const existing = await this.supabase.request<Record<string, unknown>[]>(
      `agent_profiles?user_id=eq.${encodeURIComponent(profileId)}&select=agent_id,business_name,agent_type,verification_status,service_area&limit=1`,
      req.user,
    );
    if (existing[0]) return existing[0];
    await this.supabase.request(
      `profiles?user_id=eq.${encodeURIComponent(profileId)}`,
      req.user,
      {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          full_name: body.contactName,
          phone: body.phone,
        }),
      },
    );
    const created = await this.supabase.request<Record<string, unknown>[]>(
      "agent_profiles",
      req.user,
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          user_id: profileId,
          business_name: body.businessName,
          agent_type: body.agentType,
          service_area: body.serviceArea,
          verification_status: "pending",
        }),
      },
    );
    return created[0] ?? { verification_status: "pending" };
  }

  @Post("shopping/requests")
  createRequest(
    @Body(new ZodValidationPipe(requestSchema))
    body: z.infer<typeof requestSchema>,
    @Req() req: AuthRequest,
  ) {
    return this.supabase.request<string>(
      "rpc/create_shopping_request",
      req.user,
      {
        method: "POST",
        body: JSON.stringify({
          p_title: body.title,
          p_budget_limit: body.budgetLimit,
          p_raw_input: body.rawInput,
          p_ai_parse_note: body.aiParseNote,
          p_items: body.items,
        }),
      },
    );
  }

  @Post("shopping/quotes/:id")
  submitQuote(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(quoteSchema)) body: z.infer<typeof quoteSchema>,
    @Req() req: AuthRequest,
  ) {
    this.assertUuid(id);
    return this.supabase.request<string>("rpc/submit_quote", req.user, {
      method: "POST",
      body: JSON.stringify({
        p_request_id: id,
        p_items: body.items,
        p_eta_minutes: body.etaMinutes,
        p_note: body.note,
      }),
    });
  }

  @Post("shopping/quotes/:id/accept")
  acceptQuote(@Param("id") id: string, @Req() req: AuthRequest) {
    this.assertUuid(id);
    return this.supabase.request<string>("rpc/accept_quote", req.user, {
      method: "POST",
      body: JSON.stringify({ p_quote_id: id }),
    });
  }

  @Post("shopping/quotes/:id/reject")
  rejectQuote(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(reasonSchema))
    body: z.infer<typeof reasonSchema>,
    @Req() req: AuthRequest,
  ) {
    this.assertUuid(id);
    return this.supabase.request<void>("rpc/reject_quote", req.user, {
      method: "POST",
      body: JSON.stringify({ p_quote_id: id, p_reason: body.reason }),
    });
  }

  @Patch("orders/:id/payment-method")
  choosePayment(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(paymentMethodSchema))
    body: z.infer<typeof paymentMethodSchema>,
    @Req() req: AuthRequest,
  ) {
    this.assertUuid(id);
    return this.supabase.request<void>(
      "rpc/select_order_payment_method",
      req.user,
      {
        method: "POST",
        body: JSON.stringify({ p_order_id: id, p_method: body.method }),
      },
    );
  }

  @Patch("orders/:id/status")
  updateOrder(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(statusSchema))
    body: z.infer<typeof statusSchema>,
    @Req() req: AuthRequest,
  ) {
    this.assertUuid(id);
    return this.supabase.request<void>("rpc/vendor_update_order", req.user, {
      method: "POST",
      body: JSON.stringify({
        p_order_id: id,
        p_status: body.status,
        p_note: body.note ?? null,
      }),
    });
  }

  @Post("orders/:id/basket-changes")
  requestBasketChange(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(basketSchema))
    body: z.infer<typeof basketSchema>,
    @Req() req: AuthRequest,
  ) {
    this.assertUuid(id);
    return this.supabase.request<void>(
      "rpc/vendor_request_basket_change",
      req.user,
      {
        method: "POST",
        body: JSON.stringify({
          p_order_id: id,
          p_items: body.items,
          p_reason: body.reason,
        }),
      },
    );
  }

  @Patch("basket-changes/:id")
  decideBasketChange(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(decisionSchema))
    body: z.infer<typeof decisionSchema>,
    @Req() req: AuthRequest,
  ) {
    this.assertUuid(id);
    return this.supabase.request<void>(
      "rpc/household_decide_basket_change",
      req.user,
      {
        method: "POST",
        body: JSON.stringify({ p_change_id: id, p_approve: body.approve }),
      },
    );
  }

  @Post("orders/:id/confirm-delivery")
  confirmDelivery(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(deliverySchema))
    body: z.infer<typeof deliverySchema>,
    @Req() req: AuthRequest,
  ) {
    this.assertUuid(id);
    return this.supabase.request<void>(
      "rpc/household_confirm_delivery",
      req.user,
      {
        method: "POST",
        body: JSON.stringify({ p_order_id: id, p_issue: body.issue ?? null }),
      },
    );
  }

  @Patch("admin/vendors/:id/verification")
  @UseGuards(AdminGuard)
  verifyVendor(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(verificationSchema))
    body: z.infer<typeof verificationSchema>,
    @Req() req: AuthRequest,
  ) {
    this.assertUuid(id);
    return this.supabase.request<void>("rpc/admin_verify_vendor", req.user, {
      method: "POST",
      body: JSON.stringify({ p_agent_id: id, p_status: body.status }),
    });
  }

  @Post("admin/disputes/:id/resolve")
  @UseGuards(AdminGuard)
  resolveDispute(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(resolutionSchema))
    body: z.infer<typeof resolutionSchema>,
    @Req() req: AuthRequest,
  ) {
    this.assertUuid(id);
    return this.supabase.request<void>("rpc/admin_resolve_dispute", req.user, {
      method: "POST",
      body: JSON.stringify({ p_dispute_id: id, p_resolution: body.resolution }),
    });
  }

  private assertUuid(id: string) {
    if (!uuidSchema.safeParse(id).success)
      throw new BadRequestException("Invalid resource id");
  }
}

@Module({ imports: [AuthModule], controllers: [WorkspaceOperationsController] })
export class WorkspaceOperationsModule {}
