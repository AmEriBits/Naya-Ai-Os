import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { SupabaseModule } from "./modules/database/supabase.module";
import { envSchema } from "./config/env";
import { AuthModule } from "./modules/auth/auth.module";
import { CommerceModule } from "./modules/commerce/commerce.module";
import { FulfillmentModule } from "./modules/fulfillment/fulfillment.module";
import { HealthModule } from "./modules/health/health.module";
import { IdentityModule } from "./modules/identity/identity.module";
import { CreditModule } from "./modules/credit/credit.module";
import { PaymentsModule } from "./modules/payments/payments.module";
import { VerificationModule } from "./modules/verification/verification.module";
import { MarketplaceModule } from "./modules/marketplace/marketplace.module";
import { HouseholdModule } from "./modules/household/household.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { IntelligenceModule } from "./modules/intelligence/intelligence.module";
import { AnalyticsModule } from "./modules/analytics/analytics.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config) => envSchema.parse(config),
    }),
    SupabaseModule,
    HealthModule,
    AuthModule,
    IdentityModule,
    CommerceModule,
    FulfillmentModule,
    VerificationModule,
    CreditModule,
    MarketplaceModule,
    PaymentsModule,
    HouseholdModule,
    NotificationsModule,
    IntelligenceModule,
    AnalyticsModule,
  ],
})
export class AppModule {}
