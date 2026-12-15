import { Global, Module } from "@nestjs/common";
import { NotificationRouter } from "./notification.router.js";
import { NotificationService } from "./notification.service.js";

/** Global seperti audit: dipakai hampir semua modul domain dan auth. */
@Global()
@Module({
  providers: [NotificationService, NotificationRouter],
  exports: [NotificationService, NotificationRouter],
})
export class NotificationModule {}
