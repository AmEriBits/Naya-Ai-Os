import { Injectable } from "@nestjs/common";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";

type Profile = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  created_at: string;
};

@Injectable()
export class AuthService {
  constructor(private readonly supabase: SupabaseService) {}

  async bootstrapProfile(principal: FirebasePrincipal, fullName?: string) {
    const profileId = await this.supabase.bootstrapProfile({
      ...principal,
      displayName: fullName?.trim() || principal.displayName,
    });
    const rows = await this.supabase.request<Profile[]>(
      `profiles?user_id=eq.${encodeURIComponent(profileId)}&select=user_id,email,full_name,phone,created_at&limit=1`,
      principal,
    );
    return { profile: rows[0] ?? { user_id: profileId } };
  }
}
