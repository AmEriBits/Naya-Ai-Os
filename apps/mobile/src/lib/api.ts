import { NayaApiClient } from "@naya/api-client";

const baseUrl =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3002";

export const api = new NayaApiClient(baseUrl);
