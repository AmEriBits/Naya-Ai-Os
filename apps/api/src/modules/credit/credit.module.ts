import {
  Controller,
  Get,
  Module,
  NotImplementedException,
} from "@nestjs/common";

@Controller("v1/credit")
export class CreditController {
  @Get()
  getCredit() {
    throw new NotImplementedException("Credit workflow is pending migration");
  }
}

@Module({ controllers: [CreditController] })
export class CreditModule {}
