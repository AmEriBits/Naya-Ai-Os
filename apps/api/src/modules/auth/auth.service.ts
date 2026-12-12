import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { createHash, randomUUID } from "node:crypto";
import * as argon2 from "argon2";
import type { AuthTokens, UserRole } from "@naya/shared-types";
import { PrismaService } from "../database/database.module";

type JwtPayload = {
  sub: string;
  role: UserRole;
  type: "access" | "refresh";
};

function isJwtPayload(value: unknown): value is JwtPayload {
  if (typeof value !== "object" || value === null) return false;
  const payload = value as Record<string, unknown>;
  return (
    typeof payload.sub === "string" &&
    (payload.type === "access" || payload.type === "refresh") &&
    (payload.role === "HOUSEHOLD" ||
      payload.role === "VENDOR" ||
      payload.role === "ADMIN")
  );
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(input: { email: string; password: string }): Promise<AuthTokens> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });
    if (!user || !(await argon2.verify(user.passwordHash, input.password))) {
      throw new UnauthorizedException("Invalid email or password");
    }
    return this.issuePair(user.id, user.role);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    let payload: unknown;
    try {
      payload = await this.jwt.verifyAsync(refreshToken, {
        secret: this.config.getOrThrow<string>("JWT_REFRESH_SECRET"),
      });
    } catch {
      throw new UnauthorizedException("Invalid refresh token");
    }
    if (!isJwtPayload(payload) || payload.type !== "refresh") {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const tokenHash = hashToken(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });
    if (
      !stored ||
      stored.revokedAt ||
      stored.expiresAt.getTime() <= Date.now()
    ) {
      throw new UnauthorizedException("Refresh token has been revoked");
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user) {
      throw new UnauthorizedException("User no longer exists");
    }

    const pair = await this.createPair(user.id, user.role);
    await this.prisma.$transaction([
      this.prisma.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: new Date() },
      }),
      this.prisma.refreshToken.create({
        data: {
          tokenHash: hashToken(pair.refreshToken),
          userId: user.id,
          expiresAt: new Date(
            Date.now() +
              this.config.getOrThrow<number>("JWT_REFRESH_EXPIRES_IN_SECONDS") *
                1000,
          ),
        },
      }),
    ]);
    return pair;
  }

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: {
        tokenHash: hashToken(refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
    return { loggedOut: true };
  }

  private async issuePair(userId: string, role: UserRole): Promise<AuthTokens> {
    const pair = await this.createPair(userId, role);
    await this.prisma.refreshToken.create({
      data: {
        tokenHash: hashToken(pair.refreshToken),
        userId,
        expiresAt: new Date(
          Date.now() +
            this.config.getOrThrow<number>("JWT_REFRESH_EXPIRES_IN_SECONDS") *
              1000,
        ),
      },
    });
    return pair;
  }

  private async createPair(userId: string, role: UserRole) {
    const accessExpiresIn = this.config.getOrThrow<number>(
      "JWT_ACCESS_EXPIRES_IN_SECONDS",
    );
    const refreshExpiresIn = this.config.getOrThrow<number>(
      "JWT_REFRESH_EXPIRES_IN_SECONDS",
    );
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { sub: userId, role, type: "access" },
        {
          secret: this.config.getOrThrow<string>("JWT_ACCESS_SECRET"),
          expiresIn: accessExpiresIn,
        },
      ),
      this.jwt.signAsync(
        { sub: userId, role, type: "refresh" },
        {
          secret: this.config.getOrThrow<string>("JWT_REFRESH_SECRET"),
          expiresIn: refreshExpiresIn,
          jwtid: randomUUID(),
        },
      ),
    ]);
    return { accessToken, refreshToken };
  }
}
