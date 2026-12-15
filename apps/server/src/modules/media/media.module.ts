import { Module } from "@nestjs/common";
import { MediaController } from "./media.controller.js";
import { MediaRouter } from "./media.router.js";
import { MediaService } from "./media.service.js";
import { createObjectStorage, OBJECT_STORAGE } from "./media.storage.js";

@Module({
  controllers: [MediaController],
  providers: [
    { provide: OBJECT_STORAGE, useFactory: () => createObjectStorage() },
    MediaService,
    MediaRouter,
  ],
  exports: [MediaService, MediaRouter],
})
export class MediaModule {}
