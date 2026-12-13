import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createPublicKey, verify } from "node:crypto";
import type { IncomingHttpHeaders } from "node:http";
import type { FirebasePrincipal } from "../database/supabase.module";

type FirebaseClaims = {
  aud?: string;
  iss?: string;
  sub?: string;
  exp?: number;
  iat?: number;
  auth_time?: number;
  email?: string;
  email_verified?: boolean;
  name?: string;
  role?: string;
};

type AuthenticatedRequest = {
  headers: IncomingHttpHeaders;
  user?: FirebasePrincipal;
};

const CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
let cachedCerts: Record<string, string> | null = null;
let certsExpireAt = 0;

async function getSigningCertificate(kid: string) {
  if (!cachedCerts || Date.now() >= certsExpireAt) {
    const response = await fetch(CERTS_URL);
    if (!response.ok) throw new Error("Firebase signing certificates unavailable");
    cachedCerts = (await response.json()) as Record<string, string>;
    const maxAge = response.headers.get("cache-control")?.match(/max-age=(\d+)/);
    certsExpireAt = Date.now() + Number(maxAge?.[1] ?? 3600) * 1000;
  }
  const certificate = cachedCerts[kid];
  if (!certificate) throw new Error("Unknown Firebase signing key");
  return createPublicKey(certificate);
}

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  private readonly projectId: string;

  constructor(config: ConfigService) {
    this.projectId = config.getOrThrow<string>("FIREBASE_PROJECT_ID");
  }

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";
    if (!token) throw new UnauthorizedException("Firebase ID token required");

    try {
      const [headerPart, claimsPart, signaturePart] = token.split(".");
      if (!headerPart || !claimsPart || !signaturePart) throw new Error();
      const header = JSON.parse(
        Buffer.from(headerPart, "base64url").toString("utf8"),
      ) as { alg?: string; kid?: string };
      if (header.alg !== "RS256" || !header.kid) throw new Error();
      const claims = JSON.parse(
        Buffer.from(claimsPart, "base64url").toString("utf8"),
      ) as FirebaseClaims;
      const now = Math.floor(Date.now() / 1000);
      if (
        claims.aud !== this.projectId ||
        claims.iss !== `https://securetoken.google.com/${this.projectId}` ||
        !claims.sub ||
        claims.sub.length > 128 ||
        !claims.exp ||
        claims.exp <= now ||
        !claims.iat ||
        claims.iat > now + 60 ||
        !claims.auth_time ||
        claims.auth_time > now + 60
      ) {
        throw new Error();
      }
      const key = await getSigningCertificate(header.kid);
      const signature = Buffer.from(signaturePart, "base64url");
      const valid = verify(
        "RSA-SHA256",
        Buffer.from(`${headerPart}.${claimsPart}`),
        key,
        signature,
      );
      if (!valid) throw new Error();

      request.user = {
        uid: claims.sub,
        email: claims.email ?? null,
        emailVerified: claims.email_verified === true,
        displayName: claims.name ?? null,
        token,
      };
      return true;
    } catch {
      throw new UnauthorizedException("Invalid or expired Firebase ID token");
    }
  }
}
