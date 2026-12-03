import { Global, Module } from "@nestjs/common";
import { NotificationService } from "./notification.service.js";

/** Global seperti audit: dipakai hampir semua modul domain dan auth. */
@Global()
@Module({
  providers: [NotificationService],
  exports: [NotificationService],
})
export class NotificationModule {}
