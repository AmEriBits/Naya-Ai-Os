import { firebaseAuth } from "@/app/lib/firebase";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3002/api"
).replace(/\/$/, "");
export const apiConfigured = Boolean(API_BASE_URL);

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

type ApiRequestOptions = Omit<RequestInit, "headers"> & {
  headers?: HeadersInit;
  token?: string;
};

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { token: suppliedToken, headers: suppliedHeaders, ...init } = options;
  const token =
    suppliedToken ?? (await firebaseAuth?.currentUser?.getIdToken()) ?? null;
  const headers = new Headers(suppliedHeaders);
  headers.set("Accept", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body !== undefined) headers.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new ApiRequestError(
      `GoShop API is unavailable at ${API_BASE_URL}. Start the API or configure NEXT_PUBLIC_API_URL.`,
      0,
    );
  }

  const text = await response.text();
  let payload: unknown;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const message =
      typeof payload === "object" && payload && "message" in payload
        ? Array.isArray(payload.message)
          ? payload.message.join(" ")
          : String(payload.message)
        : "GoShop could not complete that request.";
    throw new ApiRequestError(message, response.status);
  }
  return payload as T;
}
