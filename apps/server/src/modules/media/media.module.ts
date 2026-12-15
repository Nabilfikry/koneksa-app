import { Module } from "@nestjs/common";
import { MediaController } from "./media.controller.js";
import { MediaRouter } from "./media.router.js";
import { MediaService } from "./media.service.js";

@Module({
  controllers: [MediaController],
  providers: [MediaService, MediaRouter],
  exports: [MediaService, MediaRouter],
})
export class MediaModule {}
