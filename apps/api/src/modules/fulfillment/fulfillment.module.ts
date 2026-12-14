import {
  Body,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { z } from "zod";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { FirebaseAuthGuard } from "../auth/firebase-auth.guard";
import { AuthModule } from "../auth/auth.module";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";

type AuthenticatedRequest = { user: FirebasePrincipal };
const createOrderSchema = z.object({
  quoteId: z.string().uuid(),
});

@Controller("v1/orders")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Orders")
@ApiBearerAuth()
export class FulfillmentController {
  constructor(private readonly supabase: SupabaseService) {}

  @Get()
  @ApiOperation({ summary: "List orders visible to the caller" })
  list(@Req() request: AuthenticatedRequest) {
    return this.supabase.request(
      "orders?select=order_id,quote_id,status,total_amount,currency,created_at,confirmed_at,quotes(agent_profiles(agent_id,business_name)),order_events(event_type,note,occurred_at)&order=created_at.desc&limit=50",
      request.user,
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Read an order and its event timeline" })
  async get(@Param("id") id: string, @Req() request: AuthenticatedRequest) {
    if (!z.string().uuid().safeParse(id).success) {
      throw new NotFoundException("Order not found");
    }
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      `orders?order_id=eq.${encodeURIComponent(id)}&select=order_id,quote_id,status,items_snapshot,total_amount,currency,created_at,confirmed_at,quotes(agent_profiles(agent_id,business_name)),order_events(event_type,note,occurred_at)&limit=1`,
      request.user,
    );
    if (!rows[0]) throw new NotFoundException("Order not found");
    return rows[0];
  }

  @Post()
  @ApiOperation({ summary: "Accept a quote and create its order" })
  async create(
    @Body(new ZodValidationPipe(createOrderSchema))
    input: z.infer<typeof createOrderSchema>,
    @Req() request: AuthenticatedRequest,
  ) {
    const memberships = await this.supabase.request<{ household_id: string }[]>(
      "household_members?select=household_id&limit=1",
      request.user,
    );
    if (memberships.length === 0) {
      // Let the database enforce authorization without revealing vendor-visible orders.
      await this.supabase.request<string>("rpc/accept_quote", request.user, {
        method: "POST",
        body: JSON.stringify({ p_quote_id: input.quoteId }),
      });
    }

    const quoteFilter = encodeURIComponent(input.quoteId);
    const existing = await this.supabase.request<Record<string, unknown>[]>(
      `orders?quote_id=eq.${quoteFilter}&select=order_id,quote_id,status,total_amount,currency,created_at&limit=1`,
      request.user,
    );
    if (existing[0]) return { order: existing[0], reused: true };

    let orderId: string;
    try {
      orderId = await this.supabase.request<string>(
        "rpc/accept_quote",
        request.user,
        { method: "POST", body: JSON.stringify({ p_quote_id: input.quoteId }) },
      );
    } catch (error) {
      // Concurrent retries can race after both observe no existing order.
      const raced = await this.supabase.request<Record<string, unknown>[]>(
        `orders?quote_id=eq.${quoteFilter}&select=order_id,quote_id,status,total_amount,currency,created_at&limit=1`,
        request.user,
      );
      if (raced[0]) return { order: raced[0], reused: true };
      throw error;
    }
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      `orders?order_id=eq.${encodeURIComponent(orderId)}&select=order_id,quote_id,status,total_amount,currency,created_at&limit=1`,
      request.user,
    );
    return { order: rows[0] ?? { order_id: orderId }, reused: false };
  }
}

@Module({ imports: [AuthModule], controllers: [FulfillmentController] })
export class FulfillmentModule {}
