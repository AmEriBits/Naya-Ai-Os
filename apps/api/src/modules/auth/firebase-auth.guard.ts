import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { IncomingHttpHeaders } from "node:http";
import type { FirebasePrincipal } from "../database/supabase.module";
import { FirebaseClaimsService } from "./firebase-claims.service";

type AuthenticatedRequest = {
  headers: IncomingHttpHeaders;
  user?: FirebasePrincipal;
};

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  constructor(private readonly firebaseClaims: FirebaseClaimsService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";
    if (!token) throw new UnauthorizedException("Firebase ID token required");

    try {
      const claims = await this.firebaseClaims.verifyActiveSession(token);
      if (claims.email_verified !== true) {
        throw new ForbiddenException(
          "Verify your email address before accessing GoShop.",
        );
      }
      request.user = {
        uid: claims.sub,
        email: claims.email ?? null,
        emailVerified: claims.email_verified === true,
        displayName: claims.name ?? null,
        token,
        role: typeof claims.role === "string" ? claims.role : undefined,
      };
      return true;
    } catch (error) {
      if (error instanceof ForbiddenException) throw error;
      throw new UnauthorizedException(
        "Invalid, expired, or revoked Firebase session",
      );
    }
  }
}
