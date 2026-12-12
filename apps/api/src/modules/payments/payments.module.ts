import {
  Controller,
  Module,
  Post,
  NotImplementedException,
} from "@nestjs/common";

@Controller("v1/payments")
export class PaymentsController {
  @Post("checkout")
  checkout() {
    throw new NotImplementedException("Payment workflow is pending migration");
  }
}

@Module({ controllers: [PaymentsController] })
export class PaymentsModule {}
