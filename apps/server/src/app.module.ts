import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { DbModule } from "./db/db.module.js";
import { AuditModule } from "./modules/audit/audit.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { MailModule } from "./modules/mail/mail.module.js";
import { PingModule } from "./modules/ping/ping.module.js";
import { TrpcModule } from "./trpc/trpc.module.js";

@Module({
  imports: [DbModule, MailModule, AuditModule, AuthModule, HealthModule, PingModule, TrpcModule],
})
export class AppModule {}
