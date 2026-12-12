import {
  Controller,
  Get,
  Module,
  NotImplementedException,
} from "@nestjs/common";

@Controller("v1/analytics")
export class AnalyticsController {
  @Get()
  getAnalytics() {
    throw new NotImplementedException(
      "Analytics workflow is pending migration",
    );
  }
}

@Module({ controllers: [AnalyticsController] })
export class AnalyticsModule {}
