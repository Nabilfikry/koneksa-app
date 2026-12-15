import { Global, Module } from "@nestjs/common";
import { env } from "../../config/env.js";
import { MailService } from "./mail.service.js";
import { createMailTransporter, MAIL_TRANSPORTER } from "./mail.transport.js";

@Global()
@Module({
  providers: [
    { provide: MAIL_TRANSPORTER, useFactory: () => createMailTransporter(env) },
    MailService,
  ],
  exports: [MailService],
})
export class MailModule {}
