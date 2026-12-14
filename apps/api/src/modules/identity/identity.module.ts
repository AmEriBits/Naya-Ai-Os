import { Controller, Get, Module, Query, Req, UseGuards } from "@nestjs/common";
import { z } from "zod";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { AuthModule } from "../auth/auth.module";
import { FirebaseAuthGuard } from "../auth/firebase-auth.guard";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";

type AuthenticatedRequest = { user: FirebasePrincipal };
const workspaceSchema = z.enum(["household", "vendor", "admin"]);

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
    const [adminFlag] = await Promise.all([
      this.supabase.request<boolean>(
        "rpc/is_current_user_admin",
        request.user,
        {
          method: "POST",
          body: "{}",
        },
      ),
    ]);
    return {
      profile: (profiles as unknown[])[0] ?? { user_id: profileId },
      households,
      vendorProfiles,
      isAdmin: Boolean(adminFlag),
    };
  }

  @Get("workspace")
  @UseGuards(FirebaseAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Read the caller's authorized workspace dashboard data",
  })
  async getWorkspace(
    @Query("type", new ZodValidationPipe(workspaceSchema))
    type: z.infer<typeof workspaceSchema>,
    @Req() request: AuthenticatedRequest,
  ) {
    const profileId = await this.supabase.bootstrapProfile(request.user);
    const [memberships, agents, isAdmin] = await Promise.all([
      this.supabase.request<Record<string, any>[]>(
        "household_members?select=household_id,role,can_approve_spending,joined_at,households(household_id,name,delivery_address,service_area,family_size)&order=joined_at.asc&limit=10",
        request.user,
      ),
      this.supabase.request<Record<string, any>[]>(
        "agent_profiles?select=agent_id,business_name,agent_type,verification_status,service_area,rating_average,available&limit=10",
        request.user,
      ),
      this.supabase.request<boolean>(
        "rpc/is_current_user_admin",
        request.user,
        {
          method: "POST",
          body: "{}",
        },
      ),
    ]);
    if (type === "admin" && !isAdmin) {
      return {
        profileId,
        isAdmin: false,
        households: [],
        agent: null,
        requests: [],
        quotes: [],
        orders: [],
        vendors: [],
        disputes: [],
      };
    }

    const household = memberships[0]?.households ?? null;
    const agent = agents[0] ?? null;
    let requests: Record<string, any>[] = [];
    let quotes: Record<string, any>[] = [];
    let orders: Record<string, any>[] = [];
    let vendors: Record<string, any>[] = [];
    let disputes: Record<string, any>[] = [];

    if (type === "household" && household) {
      requests = await this.supabase.request<Record<string, any>[]>(
        "shopping_requests?select=request_id,title,status,budget_limit,created_at,request_items(request_item_id,item_name,quantity,unit,preferred_brand)&order=created_at.desc&limit=30",
        request.user,
      );
      const requestIds = requests.map((row) => row.request_id).filter(Boolean);
      if (requestIds.length) {
        const ids = requestIds
          .map((id) => `\"${String(id).replaceAll('"', "")}\"`)
          .join(",");
        quotes = await this.supabase.request<Record<string, any>[]>(
          `quotes?request_id=in.(${ids})&status=eq.submitted&select=quote_id,request_id,total_amount,currency,delivery_estimate,expires_at,status,rejection_reason,agent_profiles(agent_id,business_name,rating_average,service_area),shopping_requests(title),quote_items(item_name,quantity,unit,unit_price,availability,proposed_substitution)&order=created_at.desc`,
          request.user,
        );
      }
      orders = await this.supabase.request<Record<string, any>[]>(
        "orders?status=in.(awaiting_payment,confirmed,shopping,awaiting_customer_approval,ready_for_handoff,out_for_delivery,delivered,completed,disputed)&select=order_id,status,payment_method,total_amount,currency,created_at,quotes(agent_profiles(business_name)),order_events(event_type,note,occurred_at),order_basket_changes(change_id,previous_total,proposed_total,currency,items_snapshot,reason,status,created_at,decided_at)&order=created_at.desc&limit=30",
        request.user,
      );
    } else if (type === "vendor" && agent?.verification_status === "verified") {
      requests = await this.supabase.request<Record<string, any>[]>(
        "shopping_requests?status=in.(published,quoted)&select=request_id,title,status,budget_limit,created_at,request_items(request_item_id,item_name,quantity,unit,preferred_brand)&order=created_at.asc&limit=30",
        request.user,
      );
      orders = await this.supabase.request<Record<string, any>[]>(
        "orders?status=in.(awaiting_payment,confirmed,shopping,awaiting_customer_approval,ready_for_handoff,out_for_delivery,delivered,disputed)&select=order_id,status,payment_method,total_amount,currency,created_at,items_snapshot,households(name),quotes(agent_id,agent_profiles(business_name)),order_events(event_type,note,occurred_at),order_basket_changes(change_id,previous_total,proposed_total,currency,items_snapshot,reason,status,created_at,decided_at)&order=created_at.desc&limit=30",
        request.user,
      );
    } else if (type === "admin" && isAdmin) {
      [vendors, disputes, orders] = await Promise.all([
        this.supabase.request<Record<string, any>[]>(
          "agent_profiles?select=agent_id,business_name,agent_type,verification_status,service_area,rating_average,available&order=created_at.desc&limit=100",
          request.user,
        ),
        this.supabase.request<Record<string, any>[]>(
          "disputes?status=in.(open,under_review)&select=dispute_id,order_id,reason,description,status,resolution,created_at,orders(status,total_amount,currency)&order=created_at.desc&limit=100",
          request.user,
        ),
        this.supabase.request<Record<string, any>[]>(
          "orders?select=order_id,status,total_amount,currency,created_at,households(name),quotes(agent_id,agent_profiles(business_name)),order_events(event_type,note,occurred_at)&order=created_at.desc&limit=100",
          request.user,
        ),
      ]);
    }
    return {
      profileId,
      isAdmin: Boolean(isAdmin),
      households: memberships,
      agent,
      requests,
      quotes,
      orders,
      vendors,
      disputes,
    };
  }
}

@Module({
  imports: [AuthModule],
  controllers: [IdentityController],
})
export class IdentityModule {}
