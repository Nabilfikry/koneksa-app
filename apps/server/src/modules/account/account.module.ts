import { Global, Module } from "@nestjs/common";
import { AccountService } from "./account.service.js";

/** Global seperti audit: dipakai auth, notification, dan organization. */
@Global()
@Module({
  providers: [AccountService],
  exports: [AccountService],
})
export class AccountModule {}
