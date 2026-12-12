import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { envSchema } from "./config/env";
import { AnalyticsModule } from "./modules/analytics/analytics.module";
import { AuthModule } from "./modules/auth/auth.module";
import { CommerceModule } from "./modules/commerce/commerce.module";
import { CreditModule } from "./modules/credit/credit.module";
import { DatabaseModule } from "./modules/database/database.module";
import { FulfillmentModule } from "./modules/fulfillment/fulfillment.module";
import { HealthModule } from "./modules/health/health.module";
import { HouseholdModule } from "./modules/household/household.module";
import { IdentityModule } from "./modules/identity/identity.module";
import { IntelligenceModule } from "./modules/intelligence/intelligence.module";
import { JobsModule } from "./modules/jobs/jobs.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { PaymentsModule } from "./modules/payments/payments.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config) => envSchema.parse(config),
    }),
    DatabaseModule,
    JobsModule,
    HealthModule,
    AuthModule,
    IdentityModule,
    HouseholdModule,
    CommerceModule,
    FulfillmentModule,
    IntelligenceModule,
    PaymentsModule,
    CreditModule,
    NotificationsModule,
    AnalyticsModule,
  ],
})
export class AppModule {}
