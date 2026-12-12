export type HouseholdRole = "OWNER" | "MEMBER";

export function canManageHousehold(role: HouseholdRole) {
  return role === "OWNER";
}
