import {
  Controller,
  Get,
  Module,
  NotImplementedException,
} from "@nestjs/common";

@Controller("v1/orders")
export class FulfillmentController {
  @Get()
  list() {
    throw new NotImplementedException(
      "Fulfillment workflow is pending migration",
    );
  }
}

@Module({ controllers: [FulfillmentController] })
export class FulfillmentModule {}
