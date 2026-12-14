import {
  BadGatewayException,
  Body,
  Controller,
  HttpException,
  Module,
  Post,
  Req,
  ServiceUnavailableException,
  UseGuards,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { z } from "zod";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { FirebaseAuthGuard } from "../auth/firebase-auth.guard";
import { AuthModule } from "../auth/auth.module";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";

type AuthRequest = { user: FirebasePrincipal };
const inputSchema = z.object({ text: z.string().trim().min(1).max(4000) });
const resultSchema = z.object({
  items: z
    .array(
      z.object({
        item_name: z.string().trim().min(1).max(160),
        quantity: z.number().positive().max(100000),
        unit: z.string().trim().min(1).max(32),
        preferred_brand: z.string().max(100).nullable().optional(),
        substitution_allowed: z.boolean().default(false),
      }),
    )
    .max(100),
  note: z
    .string()
    .max(1000)
    .default("Review the items before sending your request."),
});

@Controller("v1/intelligence")
@UseGuards(FirebaseAuthGuard)
@ApiTags("MarketMate AI")
@ApiBearerAuth()
export class IntelligenceController {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly config: ConfigService,
  ) {}

  @Post("interpret-list")
  async interpretList(
    @Body(new ZodValidationPipe(inputSchema))
    input: z.infer<typeof inputSchema>,
    @Req() req: AuthRequest,
  ) {
    await this.supabase.bootstrapProfile(req.user);
    const apiKey = this.config.get<string>("OPENAI_API_KEY");
    if (!apiKey)
      throw new ServiceUnavailableException(
        "MarketMate AI is not configured on the server",
      );

    const allowed = await this.supabase.request<boolean>(
      "rpc/consume_ai_request",
      req.user,
      { method: "POST", body: "{}" },
    );
    if (!allowed)
      throw new HttpException(
        "Daily AI list limit reached. You can still review and submit a list manually.",
        429,
      );

    let response: Response;
    try {
      response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        signal: AbortSignal.timeout(20000),
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.config.get<string>("OPENAI_MODEL") ?? "gpt-4o-mini",
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You help Nigerian households organize grocery requests. Extract only requested items. Never invent a price, brand, quantity or unit. Use quantity 1 and unit item only when none was given. Preserve uncertainty in note. Do not infer that substitutions are allowed. Output JSON: {items:[{item_name,quantity,unit,preferred_brand,substitution_allowed}],note}.",
            },
            { role: "user", content: input.text },
          ],
        }),
      });
    } catch {
      throw new BadGatewayException("MarketMate AI could not be reached");
    }
    if (!response.ok)
      throw new BadGatewayException(
        "MarketMate AI could not interpret this list",
      );
    const payload = (await response.json()) as {
      choices?: { message?: { content?: string | null } }[];
    };
    let parsed: unknown;
    try {
      parsed = JSON.parse(payload.choices?.[0]?.message?.content ?? "{}");
    } catch {
      throw new BadGatewayException(
        "MarketMate AI returned an unreadable result",
      );
    }
    const checked = resultSchema.safeParse(parsed);
    if (!checked.success || checked.data.items.length === 0)
      throw new BadGatewayException(
        "MarketMate AI did not return a usable item list",
      );
    return checked.data;
  }
}

@Module({ imports: [AuthModule], controllers: [IntelligenceController] })
export class IntelligenceModule {}
