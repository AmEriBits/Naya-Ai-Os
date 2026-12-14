import {
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Req,
  UseGuards,
} from "@nestjs/common";
import { z } from "zod";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { FirebaseAuthGuard } from "../auth/firebase-auth.guard";
import { AuthModule } from "../auth/auth.module";
import { SupabaseService } from "../database/supabase.module";
import type { FirebasePrincipal } from "../database/supabase.module";

type AuthRequest = { user: FirebasePrincipal };

@Controller("v1/notifications")
@UseGuards(FirebaseAuthGuard)
@ApiTags("Notifications")
@ApiBearerAuth()
export class NotificationsController {
  constructor(private readonly supabase: SupabaseService) {}

  @Get()
  async list(@Req() req: AuthRequest) {
    await this.supabase.bootstrapProfile(req.user);
    return this.supabase.request(
      "notifications?select=notification_id,event_type,payload,channel,created_at,read_at&order=created_at.desc&limit=100",
      req.user,
    );
  }

  @Patch(":id/read")
  async markRead(@Param("id") id: string, @Req() req: AuthRequest) {
    if (!z.string().uuid().safeParse(id).success)
      throw new NotFoundException("Notification not found");
    await this.supabase.bootstrapProfile(req.user);
    const rows = await this.supabase.request<Record<string, unknown>[]>(
      `notifications?notification_id=eq.${encodeURIComponent(id)}&select=notification_id,read_at`,
      req.user,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ read_at: new Date().toISOString() }),
      },
    );
    if (!rows[0]) throw new NotFoundException("Notification not found");
    return rows[0];
  }
}

@Module({ imports: [AuthModule], controllers: [NotificationsController] })
export class NotificationsModule {}
