import { Module } from "@nestjs/common";
import { AccountModule } from "./modules/account/index.js";
import { AuthModule } from "./modules/auth/index.js";
import { DbModule } from "./db/db.module.js";
import { AuditModule } from "./modules/audit/index.js";
import { HealthModule } from "./modules/health/index.js";
import { MediaModule } from "./modules/media/index.js";
import { MailModule } from "./modules/mail/index.js";
import { NotificationModule } from "./modules/notification/index.js";
import { TrpcModule } from "./trpc/trpc.module.js";

@Module({
  imports: [
    DbModule,
    MailModule,
    AuditModule,
    AccountModule,
    NotificationModule,
    AuthModule,
    HealthModule,
    MediaModule,
    TrpcModule,
  ],
})
export class AppModule {}
