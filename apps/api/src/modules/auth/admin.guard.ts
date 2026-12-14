import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";

type AdminRequest = { user?: FirebasePrincipal };

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly supabase: SupabaseService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AdminRequest>();
    if (!request.user)
      throw new ForbiddenException("Admin sign-in is required");
    const isAdmin = await this.supabase.request<boolean>(
      "rpc/is_current_user_admin",
      request.user,
      {
        method: "POST",
        body: "{}",
      },
    );
    if (!isAdmin)
      throw new ForbiddenException(
        "This account does not have GoShop admin access",
      );
    return true;
  }
}
