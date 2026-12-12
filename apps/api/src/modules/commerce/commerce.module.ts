import { Body, Controller, Module, Post } from "@nestjs/common";
import { calculateQuoteTotal } from "@naya/business-logic";
import { quoteTotalSchema } from "@naya/validation";
import type { QuoteTotalInput } from "@naya/validation";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";

@Controller("v1/commerce")
export class CommerceController {
  @Post("quote-total")
  calculateTotal(
    @Body(new ZodValidationPipe(quoteTotalSchema))
    input: QuoteTotalInput,
  ) {
    return { total: calculateQuoteTotal(input.items) };
  }
}

@Module({
  controllers: [CommerceController],
})
export class CommerceModule {}
