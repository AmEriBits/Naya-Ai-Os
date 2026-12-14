import { Injectable } from "@nestjs/common";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";
import { FirebaseClaimsService } from "./firebase-claims.service";

type Profile = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  created_at: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly firebaseClaims: FirebaseClaimsService,
  ) {}

  async bootstrapProfile(principal: FirebasePrincipal, fullName?: string) {
    if (principal.role !== "authenticated") {
      await this.firebaseClaims.ensureSupabaseRole(principal.uid);
      return { profile: null, roleRefreshRequired: true };
    }
    const profileId = await this.supabase.bootstrapProfile({
      ...principal,
      displayName: fullName?.trim() || principal.displayName,
    });
    const rows = await this.supabase.request<Profile[]>(
      `profiles?user_id=eq.${encodeURIComponent(profileId)}&select=user_id,email,full_name,phone,created_at&limit=1`,
      principal,
    );
    return {
      profile: rows[0] ?? { user_id: profileId },
      roleRefreshRequired: false,
    };
  }
}
