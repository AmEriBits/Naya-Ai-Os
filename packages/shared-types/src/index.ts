export type UserRole = "HOUSEHOLD" | "VENDOR" | "ADMIN";

export type ApiError = {
  message: string;
  statusCode: number;
};

export type HealthResponse = {
  status: "ok";
  service: "goshop-api";
  timestamp: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type QuoteLine = {
  itemName: string;
  quantity: number;
  unitPrice: number;
};

export type QuoteTotalInput = {
  items: QuoteLine[];
};
