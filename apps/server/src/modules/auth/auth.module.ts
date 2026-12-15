import { Global, Module } from "@nestjs/common";
import { AuthRouter } from "./auth.router.js";
import { AuthService } from "./auth.service.js";

@Global()
@Module({
  providers: [AuthService, AuthRouter],
  exports: [AuthService, AuthRouter],
})
export class AuthModule {}
