import {
  Controller,
  Get,
  Module,
  NotImplementedException,
} from "@nestjs/common";

@Controller("v1/notifications")
export class NotificationsController {
  @Get()
  list() {
    throw new NotImplementedException(
      "Notification workflow is pending migration",
    );
  }
}

@Module({ controllers: [NotificationsController] })
export class NotificationsModule {}
