import {
  BadRequestException,
  ForbiddenException,
  Body,
  Controller,
  Headers,
  Get,
  HttpCode,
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
const applicationSchema = z.object({
  requestedAmount: z.number().int().min(1000).max(5_000_000),
  repaymentPeriodDays: z.number().int().min(7).max(90),
  employmentVerificationId: z.string().uuid(),
});
const mandateSchema = z.object({
  accountName: z.string().trim().min(2).max(120),
  accountNumberMasked: z.string().trim().min(3).max(32),
  bankCode: z.string().trim().min(2).max(16),
  consent: z.literal(true),
});

@Controller("v1/credit")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Credit")
@ApiBearerAuth()
export class CreditController {
  constructor(private readonly supabase: SupabaseService) {}

  @Get("eligibility")
  async eligibility(@Req() req: AuthRequest) {
    await this.supabase.bootstrapProfile(req.user);
    const decision = await this.supabase.request<
      Record<string, unknown> | Record<string, unknown>[]
    >("rpc/check_credit_eligibility", req.user, { method: "POST", body: "{}" });
    const row = Array.isArray(decision) ? decision[0] : decision;
    const factors = (row?.factors ?? {}) as Record<string, unknown>;
    return {
      decisionId: row?.credit_eligibility_decision_id,
      state: row?.decision,
      factors,
      decidedAt: row?.decided_at,
      expiresAt: row?.expires_at,
      decisionNotice:
        "This is an account status check, not a credit approval or offer.",
    };
  }

  @Get("account")
  async account(@Req() req: AuthRequest) {
    await this.supabase.bootstrapProfile(req.user);
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      "credit_accounts?select=credit_account_id,status,credit_limit,outstanding_balance,currency,approved_at&limit=1",
      req.user,
    );
    const value = rows[0];
    if (!value)
      return {
        status: "not_open",
        creditLimit: 0,
        outstandingBalance: 0,
        availableAmount: 0,
        currency: "NGN",
      };
    const limit = Number(value.credit_limit ?? 0);
    const outstanding = Number(value.outstanding_balance ?? 0);
    return { ...value, availableAmount: Math.max(0, limit - outstanding) };
  }

  @Post("applications")
  @HttpCode(202)
  async apply(
    @Body(new ZodValidationPipe(applicationSchema))
    body: z.infer<typeof applicationSchema>,
    @Req() req: AuthRequest,
  ) {
    const userId = await this.supabase.bootstrapProfile(req.user);
    const [kyc, employment] = await Promise.all([
      this.supabase.request<{ status: string }[]>(
        "kyc_submissions?select=status&order=submitted_at.desc&limit=1",
        req.user,
      ),
      this.supabase.request<
        { employment_verification_id: string; status: string }[]
      >(
        "employment_verifications?select=employment_verification_id,status&order=submitted_at.desc&limit=1",
        req.user,
      ),
    ]);
    if (
      kyc[0]?.status !== "verified" ||
      employment[0]?.status !== "verified" ||
      employment[0].employment_verification_id !== body.employmentVerificationId
    ) {
      throw new ForbiddenException(
        "Complete KYC and employment verification before applying for GoShop Flex",
      );
    }
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      "credit_applications?select=credit_application_id,status,requested_amount,currency,repayment_period_days,created_at",
      req.user,
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          user_id: userId,
          employment_verification_id: body.employmentVerificationId,
          requested_amount: body.requestedAmount,
          repayment_period_days: body.repaymentPeriodDays,
        }),
      },
    );
    return {
      ...rows[0],
      decisionNotice:
        "Application received for review. Submission does not guarantee credit approval.",
    };
  }
}

@Controller("v1/loans")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Credit")
@ApiBearerAuth()
class LoansController {
  constructor(private readonly supabase: SupabaseService) {}
  @Get()
  async list(@Req() req: AuthRequest) {
    await this.supabase.bootstrapProfile(req.user);
    return this.supabase.request(
      "loans?select=loan_id,principal_amount,outstanding_amount,currency,status,disbursed_at,due_at&order=due_at.asc",
      req.user,
    );
  }
}

@Controller("v1/repayments")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Credit")
@ApiBearerAuth()
class RepaymentsController {
  constructor(private readonly supabase: SupabaseService) {}
  @Get()
  async list(@Req() req: AuthRequest) {
    await this.supabase.bootstrapProfile(req.user);
    return this.supabase.request(
      "repayments?select=repayment_id,loan_id,amount,currency,status,due_at,paid_at,provider_reference,repayment_transactions(repayment_transaction_id,provider,provider_reference,amount,currency,status,occurred_at,settled_at)&order=due_at.asc",
      req.user,
    );
  }
}

@Controller("v1/repayment-mandates")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Credit")
@ApiBearerAuth()
class RepaymentMandatesController {
  constructor(private readonly supabase: SupabaseService) {}
  @Post()
  @HttpCode(202)
  async create(
    @Headers("idempotency-key") idempotencyKey: string | undefined,
    @Body(new ZodValidationPipe(mandateSchema))
    body: z.infer<typeof mandateSchema>,
    @Req() req: AuthRequest,
  ) {
    if (
      !idempotencyKey ||
      idempotencyKey.length < 8 ||
      idempotencyKey.length > 128
    )
      throw new BadRequestException(
        "An Idempotency-Key header of 8 to 128 characters is required",
      );
    const userId = await this.supabase.bootstrapProfile(req.user);
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      "repayment_mandates?select=repayment_mandate_id,status,provider,created_at",
      req.user,
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          user_id: userId,
          account_name: body.accountName,
          account_number_masked: body.accountNumberMasked,
          bank_code: body.bankCode,
          consented_at: new Date().toISOString(),
          idempotency_key: idempotencyKey,
        }),
      },
    );
    return {
      ...rows[0],
      note: "Mandate request recorded; provider activation is pending integration.",
    };
  }
}

@Module({
  imports: [AuthModule],
  controllers: [
    CreditController,
    LoansController,
    RepaymentsController,
    RepaymentMandatesController,
  ],
})
export class CreditModule {}
