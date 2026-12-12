export type ShoppingRequestStatus =
  "draft" | "published" | "quoted" | "accepted" | "expired" | "cancelled";

export function canPublishShoppingRequest(status: ShoppingRequestStatus) {
  return status === "draft";
}
