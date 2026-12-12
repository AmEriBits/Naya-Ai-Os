import {
  Controller,
  Get,
  Module,
  NotImplementedException,
} from "@nestjs/common";

@Controller("v1/households")
export class HouseholdController {
  @Get()
  list() {
    throw new NotImplementedException(
      "Household workflow is pending migration",
    );
  }
}

@Module({ controllers: [HouseholdController] })
export class HouseholdModule {}
