import {
  Body,
  Controller,
  Get,
  HttpCode,
  Module,
  NotFoundException,
  Patch,
  Param,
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
const kycSchema = z.object({
  idType: z.enum(["nin", "passport", "drivers_license", "voters_card"]),
  maskedId: z.string().trim().min(3).max(32),
  consent: z.literal(true),
});
const employmentSchema = z.object({
  employmentType: z.enum(["company", "military", "police", "banker", "other"]),
  employerName: z.string().trim().min(2).max(160),
  workEmail: z.email().optional(),
  maskedEmployeeId: z.string().trim().max(32).optional(),
  consent: z.literal(true),
});
const reviewSchema = z.object({
  status: z.enum(["verified", "rejected", "needs_more_information"]),
  reviewNote: z.string().trim().max(1000).optional(),
});
const creditDecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  creditLimit: z.number().int().min(1000).max(5_000_000).optional(),
});

@Controller("v1/kyc")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Verification")
@ApiBearerAuth()
class KycController {
  constructor(private readonly supabase: SupabaseService) {}

  @Post("submissions")
  @HttpCode(202)
  async submit(
    @Body(new ZodValidationPipe(kycSchema)) body: z.infer<typeof kycSchema>,
    @Req() req: AuthRequest,
  ) {
    const userId = await this.supabase.bootstrapProfile(req.user);
    return this.supabase
      .request(
        "kyc_submissions?select=kyc_submission_id,status,provider,submitted_at",
        req.user,
        {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({
            user_id: userId,
            id_type: body.idType,
            masked_id: body.maskedId,
            consented_at: new Date().toISOString(),
          }),
        },
      )
      .then((rows: unknown) => (Array.isArray(rows) ? rows[0] : rows));
  }

  @Get("status")
  async status(@Req() req: AuthRequest) {
    await this.supabase.bootstrapProfile(req.user);
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      "kyc_submissions?select=kyc_submission_id,id_type,status,provider,provider_reference,submitted_at,reviewed_at&order=submitted_at.desc&limit=1",
      req.user,
    );
    if (!rows[0]) return { submission: null, history: [], providerChecks: [] };
    const id = encodeURIComponent(String(rows[0].kyc_submission_id));
    const [history, providerChecks] = await Promise.all([
      this.supabase.request(
        "verification_case_events?kyc_submission_id=eq." +
          id +
          "&select=previous_status,new_status,provider,provider_reference,note,occurred_at&order=occurred_at.desc",
        req.user,
      ),
      this.supabase.request(
        "verification_provider_checks?kyc_submission_id=eq." +
          id +
          "&select=provider,check_type,provider_reference,status,result_summary,checked_at&order=checked_at.desc",
        req.user,
      ),
    ]);
    return { submission: rows[0], history, providerChecks };
  }
}

@Controller("v1/employment/verifications")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Verification")
@ApiBearerAuth()
class EmploymentController {
  constructor(private readonly supabase: SupabaseService) {}

  @Post()
  @HttpCode(202)
  async submit(
    @Body(new ZodValidationPipe(employmentSchema))
    body: z.infer<typeof employmentSchema>,
    @Req() req: AuthRequest,
  ) {
    const userId = await this.supabase.bootstrapProfile(req.user);
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      "employment_verifications?select=employment_verification_id,status,provider,submitted_at",
      req.user,
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          user_id: userId,
          employment_type: body.employmentType,
          employer_name: body.employerName,
          work_email: body.workEmail,
          employee_id_masked: body.maskedEmployeeId,
          consented_at: new Date().toISOString(),
        }),
      },
    );
    return rows[0];
  }

  @Get(":id")
  async get(@Param("id") id: string, @Req() req: AuthRequest) {
    if (!z.string().uuid().safeParse(id).success)
      throw new NotFoundException("Employment verification not found");
    await this.supabase.bootstrapProfile(req.user);
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      `employment_verifications?employment_verification_id=eq.${encodeURIComponent(id)}&select=employment_verification_id,employment_type,employer_name,status,provider,provider_reference,submitted_at,reviewed_at&limit=1`,
      req.user,
    );
    if (!rows[0])
      throw new NotFoundException("Employment verification not found");
    const [history, providerChecks] = await Promise.all([
      this.supabase.request(
        `verification_case_events?employment_verification_id=eq.${encodeURIComponent(id)}&select=previous_status,new_status,provider,provider_reference,note,occurred_at&order=occurred_at.desc`,
        req.user,
      ),
      this.supabase.request(
        `verification_provider_checks?employment_verification_id=eq.${encodeURIComponent(id)}&select=provider,check_type,provider_reference,status,result_summary,checked_at&order=checked_at.desc`,
        req.user,
      ),
    ]);
    return { verification: rows[0], history, providerChecks };
  }
}

@Controller("v1/admin")
@UseGuards(FirebaseAuthGuard, AdminGuard)
@ApiTags("Admin Reviews")
@ApiBearerAuth()
class AdminReviewsController {
  constructor(private readonly supabase: SupabaseService) {}

  @Patch("kyc/submissions/:id")
  async reviewKyc(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(reviewSchema))
    body: z.infer<typeof reviewSchema>,
    @Req() req: AuthRequest,
  ) {
    await this.supabase.bootstrapProfile(req.user);
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      `kyc_submissions?kyc_submission_id=eq.${encodeURIComponent(id)}&select=kyc_submission_id,status,reviewed_at`,
      req.user,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          status: body.status,
          review_note: body.reviewNote,
          reviewed_at: new Date().toISOString(),
        }),
      },
    );
    if (!rows[0])
      throw new NotFoundException(
        "KYC submission not found or admin access is required",
      );
    return rows[0];
  }

  @Patch("employment/verifications/:id")
  async reviewEmployment(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(reviewSchema))
    body: z.infer<typeof reviewSchema>,
    @Req() req: AuthRequest,
  ) {
    await this.supabase.bootstrapProfile(req.user);
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      `employment_verifications?employment_verification_id=eq.${encodeURIComponent(id)}&select=employment_verification_id,status,reviewed_at`,
      req.user,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          status: body.status,
          review_note: body.reviewNote,
          reviewed_at: new Date().toISOString(),
        }),
      },
    );
    if (!rows[0])
      throw new NotFoundException(
        "Employment verification not found or admin access is required",
      );
    return rows[0];
  }

  @Patch("credit/applications/:id")
  async decideCredit(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(creditDecisionSchema))
    body: z.infer<typeof creditDecisionSchema>,
    @Req() req: AuthRequest,
  ) {
    await this.supabase.bootstrapProfile(req.user);
    return this.supabase.request(
      "rpc/admin_decide_credit_application",
      req.user,
      {
        method: "POST",
        body: JSON.stringify({
          p_application_id: id,
          p_decision: body.decision,
          p_credit_limit: body.creditLimit ?? null,
        }),
      },
    );
  }
}

@Module({
  imports: [AuthModule],
  controllers: [KycController, EmploymentController, AdminReviewsController],
})
export class VerificationModule {}
