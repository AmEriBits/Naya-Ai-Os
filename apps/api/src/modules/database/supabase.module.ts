import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  Global,
  Injectable,
  Logger,
  Module,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

export type FirebasePrincipal = {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  token: string;
  role?: string;
};

@Injectable()
export class SupabaseService {
  private readonly logger = new Logger(SupabaseService.name);
  private readonly baseUrl: string;
  private readonly anonKey: string;
  private readonly privilegedKey?: string;

  constructor(config: ConfigService) {
    this.baseUrl = config.getOrThrow<string>("SUPABASE_URL").replace(/\/$/, "");
    this.anonKey = config.getOrThrow<string>("SUPABASE_ANON_KEY");
    this.privilegedKey =
      config.get<string>("SUPABASE_SECRET_KEY") ??
      config.get<string>("SUPABASE_SERVICE_ROLE_KEY");
  }

  async request<T>(
    path: string,
    principal: FirebasePrincipal,
    init: RequestInit = {},
  ): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set("apikey", this.anonKey);
    headers.set("Authorization", `Bearer ${principal.token}`);
    headers.set("Content-Type", "application/json");
    const response = await fetch(`${this.baseUrl}/rest/v1/${path}`, {
      ...init,
      headers,
    });
    const body = await response.text();
    const result = body ? JSON.parse(body) : null;
    if (!response.ok) {
      if (response.status === 401) {
        const reason =
          typeof result?.message === "string" ? result.message : "Invalid JWT";
        this.logger.warn(`Supabase rejected Firebase token: ${reason}`);
        throw new UnauthorizedException(
          "Supabase rejected the Firebase session. Confirm Firebase third-party authentication is enabled for this Supabase project and uses Firebase project ID goshop-dev-1234, then sign in again.",
        );
      }
      if (response.status === 403) {
        throw new ForbiddenException(
          "This GoShop resource is not available to this account",
        );
      }
      if (response.status === 400) {
        const message =
          typeof result?.message === "string"
            ? result.message
            : "The GoShop request could not be completed";
        throw new BadRequestException(message);
      }
      throw new BadGatewayException("GoShop data service request failed");
    }
    return result as T;
  }

  async bootstrapProfile(principal: FirebasePrincipal) {
    return this.request<string>("rpc/ensure_firebase_profile", principal, {
      method: "POST",
      body: JSON.stringify({ p_full_name: principal.displayName }),
    });
  }

  async privilegedRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
    if (!this.privilegedKey) {
      throw new BadGatewayException(
        "This server operation is not configured yet",
      );
    }
    const headers = new Headers(init.headers);
    headers.set("apikey", this.privilegedKey);
    // Modern sb_secret_* keys are opaque API keys, not JWTs. Do not also send
    // them as Bearer tokens. Legacy service_role JWT keys work as apikey-only.
    headers.set("Content-Type", "application/json");
    const response = await fetch(`${this.baseUrl}/rest/v1/${path}`, {
      ...init,
      headers,
    });
    const body = await response.text();
    const result = body ? JSON.parse(body) : null;
    if (!response.ok)
      throw new BadGatewayException("GoShop data service operation failed");
    return result as T;
  }
}

@Global()
@Module({ providers: [SupabaseService], exports: [SupabaseService] })
export class SupabaseModule {}
