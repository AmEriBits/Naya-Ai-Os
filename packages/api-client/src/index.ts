import type {
  AuthTokens,
  HealthResponse,
  QuoteTotalInput,
} from "@naya/shared-types";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
  }
}

function isErrorPayload(value: unknown): value is { message: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof value.message === "string"
  );
}

export class NayaApiClient {
  constructor(
    private readonly baseUrl: string,
    private readonly getAccessToken?: () => string | undefined,
  ) {}

  async health(): Promise<HealthResponse> {
    return this.request("/health");
  }

  async quoteTotal(input: QuoteTotalInput): Promise<{ total: number }> {
    return this.request("/v1/commerce/quote-total", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async login(email: string, password: string): Promise<AuthTokens> {
    return this.request("/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    return this.request("/v1/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const accessToken = this.getAccessToken?.();
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...init.headers,
      },
    });
    const payload: unknown = await response.json();
    if (!response.ok) {
      const message = isErrorPayload(payload)
        ? payload.message
        : `Request failed with status ${response.status}`;
      throw new ApiError(message, response.status);
    }
    return payload as T;
  }
}
