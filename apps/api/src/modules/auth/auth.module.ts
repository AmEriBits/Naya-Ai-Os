import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { FirebaseAuthGuard } from "./firebase-auth.guard";
import { FirebaseClaimsService } from "./firebase-claims.service";
import { AdminGuard } from "./admin.guard";

@Module({
  imports: [ConfigModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    FirebaseAuthGuard,
    FirebaseClaimsService,
    AdminGuard,
  ],
  exports: [FirebaseAuthGuard, FirebaseClaimsService, AdminGuard],
})
export class AuthModule {}
