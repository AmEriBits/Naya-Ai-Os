import {
  BadGatewayException,
  BadRequestException,
  Body,
  Controller,
  Headers,
  InternalServerErrorException,
  Module,
  Param,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  createHash,
  createHmac,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import { z } from "zod";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { FirebaseAuthGuard } from "../auth/firebase-auth.guard";
import { AuthModule } from "../auth/auth.module";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";

type AuthRequest = { user: FirebasePrincipal; rawBody?: Buffer };
const checkoutSchema = z.object({
  paymentMethod: z.enum([
    "goshop_pay_now",
    "goshop_flex_month_end",
    "goshop_group_buying",
  ]),
});
const redemptionSchema = z.object({ code: z.string().regex(/^\d{6}$/) });
const paystackInitialize = "https://api.paystack.co/transaction/initialize";
const paystackVerify = "https://api.paystack.co/transaction/verify/";

function sixDigitCode() {
  return String(randomInt(100_000, 1_000_000));
}

function codeHash(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

@Controller("v1/orders/:id/checkout-authorisations")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Payments")
@ApiBearerAuth()
class CheckoutController {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly config: ConfigService,
  ) {}

  @Post()
  async authorise(
    @Param("id") orderId: string,
    @Headers("idempotency-key") idempotencyKey: string | undefined,
    @Body(new ZodValidationPipe(checkoutSchema))
    body: z.infer<typeof checkoutSchema>,
    @Req() req: AuthRequest,
  ) {
    if (
      !idempotencyKey ||
      idempotencyKey.length < 8 ||
      idempotencyKey.length > 128
    ) {
      throw new BadRequestException(
        "An Idempotency-Key header of 8 to 128 characters is required",
      );
    }
    if (body.paymentMethod === "goshop_group_buying") {
      throw new BadRequestException(
        "Group buying checkout requires an active group purchase and is not enabled yet",
      );
    }
    const providerMethod =
      body.paymentMethod === "goshop_pay_now" ? "paystack" : "goshop_flex";
    if (providerMethod === "paystack") {
      if (!this.config.get<string>("PAYSTACK_SECRET_KEY"))
        throw new BadGatewayException(
          "Paystack checkout is not configured on the API yet",
        );
      if (!req.user.email || !req.user.emailVerified)
        throw new BadRequestException(
          "A verified account email is required for Paystack checkout",
        );
    }
    const orders = await this.supabase.request<{ currency: string }[]>(
      `orders?order_id=eq.${encodeURIComponent(orderId)}&select=currency&limit=1`,
      req.user,
    );
    if (!orders[0])
      throw new BadRequestException("Order is not available to this account");
    if (providerMethod === "paystack" && orders[0].currency !== "NGN")
      throw new BadRequestException(
        "Paystack checkout currently supports NGN orders only",
      );
    const code = providerMethod === "goshop_flex" ? sixDigitCode() : null;
    const record = await this.supabase.request<
      Record<string, unknown> | Record<string, unknown>[]
    >("rpc/authorise_order_checkout", req.user, {
      method: "POST",
      body: JSON.stringify({
        p_order_id: orderId,
        p_payment_method: providerMethod,
        p_idempotency_key: idempotencyKey,
        p_code_hash: code ? codeHash(code) : null,
      }),
    });
    const authorization = Array.isArray(record) ? record[0] : record;
    if (!authorization)
      throw new InternalServerErrorException(
        "Checkout authorisation was not created",
      );
    const safeAuthorization = Object.fromEntries(
      [
        "checkout_authorisation_id",
        "order_id",
        "payment_method",
        "status",
        "amount",
        "currency",
        "provider_reference",
        "authorization_url",
        "created_at",
        "code_expires_at",
      ]
        .filter((key) => key in authorization)
        .map((key) => [key, authorization[key]]),
    );

    if (providerMethod === "goshop_flex") {
      return {
        ...safeAuthorization,
        cashierCode: code,
        note: "Cashier code expires in 10 minutes. Credit is recorded when the vendor redeems it.",
      };
    }

    if (authorization.provider_reference && authorization.authorization_url) {
      return {
        ...safeAuthorization,
        providerReference: authorization.provider_reference,
        authorizationUrl: authorization.authorization_url,
      };
    }

    const secret = this.config.getOrThrow<string>("PAYSTACK_SECRET_KEY");
    const amountKobo = Math.round(Number(authorization.amount) * 100);
    const response = await fetch(paystackInitialize, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: req.user.email,
        amount: amountKobo,
        currency: authorization.currency,
        reference: `${authorization.checkout_authorisation_id}`,
      }),
    });
    const result = (await response.json()) as {
      status?: boolean;
      message?: string;
      data?: {
        reference?: string;
        authorization_url?: string;
        access_code?: string;
      };
    };
    if (
      !response.ok ||
      !result.status ||
      !result.data?.reference ||
      !result.data.authorization_url
    ) {
      throw new BadGatewayException(
        result.message ?? "Paystack could not start checkout",
      );
    }
    await this.supabase.privilegedRequest(
      `checkout_authorisations?checkout_authorisation_id=eq.${encodeURIComponent(String(authorization.checkout_authorisation_id))}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          provider_reference: result.data.reference,
          authorization_url: result.data.authorization_url,
        }),
      },
    );
    return {
      ...safeAuthorization,
      providerReference: result.data.reference,
      authorizationUrl: result.data.authorization_url,
      accessCode: result.data.access_code,
    };
  }
}

@Controller("v1/checkout/redemptions")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Payments")
@ApiBearerAuth()
class CheckoutRedemptionController {
  constructor(private readonly supabase: SupabaseService) {}

  @Post()
  async redeem(
    @Body(new ZodValidationPipe(redemptionSchema))
    body: z.infer<typeof redemptionSchema>,
    @Req() req: AuthRequest,
  ) {
    await this.supabase.bootstrapProfile(req.user);
    const result = await this.supabase.request<
      Record<string, unknown> | Record<string, unknown>[]
    >("rpc/redeem_checkout_code", req.user, {
      method: "POST",
      body: JSON.stringify({ p_code_hash: codeHash(body.code) }),
    });
    const authorization = Array.isArray(result) ? result[0] : result;
    if (!authorization)
      throw new InternalServerErrorException(
        "Cashier redemption could not be completed",
      );
    return Object.fromEntries(
      [
        "checkout_authorisation_id",
        "order_id",
        "payment_method",
        "status",
        "amount",
        "currency",
        "authorised_at",
      ]
        .filter((key) => key in authorization)
        .map((key) => [key, authorization[key]]),
    );
  }
}

@Controller("v1/webhooks/paystack")
@ApiTags("Webhooks")
class PaystackWebhookController {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly config: ConfigService,
  ) {}

  @Post()
  async receive(
    @Headers("x-paystack-signature") signature: string | undefined,
    @Req() req: AuthRequest,
    @Body() body: Record<string, unknown>,
  ) {
    const secret = this.config.get<string>("PAYSTACK_SECRET_KEY");
    if (!secret)
      throw new BadGatewayException(
        "Paystack webhook verification is not configured",
      );
    if (!signature || !req.rawBody)
      throw new UnauthorizedException("Signed Paystack webhook required");
    const expected = createHmac("sha512", secret).update(req.rawBody).digest();
    let supplied: Buffer;
    try {
      supplied = Buffer.from(signature, "hex");
    } catch {
      throw new UnauthorizedException("Invalid Paystack signature");
    }
    if (
      expected.length !== supplied.length ||
      !timingSafeEqual(expected, supplied)
    )
      throw new UnauthorizedException("Invalid Paystack signature");

    const event = String(body.event ?? "");
    const data = body.data as Record<string, unknown> | undefined;
    const reference = typeof data?.reference === "string" ? data.reference : "";
    if (!reference)
      throw new BadRequestException("Paystack event reference is missing");

    if (event === "charge.success") {
      const secretKey = secret;
      const verificationResponse = await fetch(
        `${paystackVerify}${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${secretKey}` } },
      );
      const verification = (await verificationResponse.json()) as {
        status?: boolean;
        data?: {
          status?: string;
          reference?: string;
          amount?: number;
          currency?: string;
        };
      };
      if (
        !verificationResponse.ok ||
        !verification.status ||
        verification.data?.status !== "success" ||
        verification.data.reference !== reference
      ) {
        throw new BadRequestException(
          "Paystack transaction could not be verified",
        );
      }
      const rows = await this.supabase.privilegedRequest<
        { amount: number; currency: string }[]
      >(
        `checkout_authorisations?provider_reference=eq.${encodeURIComponent(reference)}&select=amount,currency&limit=1`,
      );
      const expectedAmount = Math.round(Number(rows[0]?.amount ?? -1) * 100);
      if (
        !rows[0] ||
        verification.data.amount !== expectedAmount ||
        verification.data.currency !== rows[0].currency
      ) {
        throw new BadRequestException(
          "Verified Paystack amount or currency does not match the order",
        );
      }
    }

    const safeEventPayload = {
      id: body.id ?? `${event}:${reference}`,
      event,
      data: {
        id: data?.id,
        reference,
        status: data?.status,
        amount: data?.amount,
        currency: data?.currency,
      },
    };
    await this.supabase.privilegedRequest("rpc/record_paystack_event", {
      method: "POST",
      body: JSON.stringify({ p_payload: safeEventPayload }),
    });
    return { received: true };
  }
}

@Module({
  imports: [AuthModule],
  controllers: [
    CheckoutController,
    CheckoutRedemptionController,
    PaystackWebhookController,
  ],
})
export class PaymentsModule {}
