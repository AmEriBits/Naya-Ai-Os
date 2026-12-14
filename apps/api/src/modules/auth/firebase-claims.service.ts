import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { applicationDefault, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

@Injectable()
export class FirebaseClaimsService {
  private readonly logger = new Logger(FirebaseClaimsService.name);
  private readonly projectId: string;
  private readonly nodeEnv: string;
  private readonly credentialsPath?: string;

  constructor(config: ConfigService) {
    this.projectId = config.getOrThrow<string>("FIREBASE_PROJECT_ID");
    this.nodeEnv = config.get<string>("NODE_ENV") ?? "development";
    this.credentialsPath = config.get<string>("GOOGLE_APPLICATION_CREDENTIALS");
  }

  async assertReady() {
    try {
      this.assertLocalCredentialsAvailable();
      await this.adminAuth().listUsers(1);
    } catch (error) {
      this.logger.error(
        `Firebase Admin readiness check failed: ${this.describeError(error)}`,
      );
      throw new ServiceUnavailableException(
        "Firebase Admin credentials are missing or cannot manage users. Configure GOOGLE_APPLICATION_CREDENTIALS on the API server before signing in.",
      );
    }
  }

  async ensureSupabaseRole(uid: string) {
    try {
      this.assertLocalCredentialsAvailable();
      const auth = this.adminAuth();
      const user = await auth.getUser(uid);
      if (user.customClaims?.role === "authenticated") return;
      await auth.setCustomUserClaims(uid, {
        ...user.customClaims,
        role: "authenticated",
      });
    } catch (error) {
      this.logger.error(
        `Firebase custom-claim update failed: ${this.describeError(error)}`,
      );
      throw new ServiceUnavailableException(
        "Firebase Admin could not update this account's role claim. Check the API server log for the Firebase error code.",
      );
    }
  }

  async listAccounts(pageToken?: string) {
    const page = await this.adminAuth().listUsers(100, pageToken);
    return {
      users: page.users.map((user) => ({
        uid: user.uid,
        email: user.email ?? null,
        displayName: user.displayName ?? null,
        disabled: user.disabled,
        emailVerified: user.emailVerified,
        createdAt: user.metadata.creationTime ?? null,
        lastSignInAt: user.metadata.lastSignInTime ?? null,
      })),
      nextPageToken: page.pageToken ?? null,
    };
  }

  async setAccountDisabled(uid: string, disabled: boolean) {
    const updated = await this.adminAuth().updateUser(uid, { disabled });
    return {
      uid: updated.uid,
      disabled: updated.disabled,
    };
  }

  async revokeAccountSessions(uid: string) {
    await this.adminAuth().revokeRefreshTokens(uid);
    return { uid, revoked: true };
  }

  async verifyActiveSession(token: string) {
    return this.adminAuth().verifyIdToken(token, true);
  }

  private describeError(error: unknown) {
    if (!error || typeof error !== "object") return String(error);
    const details = error as { code?: unknown; message?: unknown };
    const code =
      typeof details.code === "string" ? details.code : "unknown-code";
    const message =
      typeof details.message === "string" ? details.message : "unknown error";
    return `${code}: ${message}`;
  }

  private assertLocalCredentialsAvailable() {
    if (this.nodeEnv === "production" || this.credentialsPath) return;
    const applicationDefaultPath = join(
      homedir(),
      ".config",
      "gcloud",
      "application_default_credentials.json",
    );
    if (!existsSync(applicationDefaultPath)) {
      throw new Error("Firebase Admin credentials are not configured");
    }
  }

  private adminAuth() {
    const app =
      getApps().find((candidate) => candidate.name === "goshop-api") ??
      initializeApp(
        {
          credential: applicationDefault(),
          projectId: this.projectId,
        },
        "goshop-api",
      );
    return getAuth(app);
  }
}
