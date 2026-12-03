import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { DbModule } from "./db/db.module.js";
import { AuditModule } from "./modules/audit/audit.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { MediaModule } from "./modules/media/media.module.js";
import { MailModule } from "./modules/mail/mail.module.js";
import { NotificationModule } from "./modules/notification/notification.module.js";
import { TrpcModule } from "./trpc/trpc.module.js";

@Module({
  imports: [
    DbModule,
    MailModule,
    AuditModule,
    NotificationModule,
    AuthModule,
    HealthModule,
    MediaModule,
    TrpcModule,
  ],
})
export class AppModule {}
