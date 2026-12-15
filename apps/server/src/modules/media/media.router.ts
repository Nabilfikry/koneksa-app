import { Inject, Injectable } from "@nestjs/common";
import { z } from "zod";
import { protectedProcedure, router } from "../../trpc/trpc.js";
import { MAX_IMAGE_BYTES } from "./media.validate.js";
import { MediaService } from "./media.service.js";

/** Panjang base64 maksimum untuk MAX_IMAGE_BYTES biner. */
const MAX_BASE64 = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 8;

function createMediaRouter(svc: MediaService) {
  return router({
    /** Unggah gambar (sudah dikompres klien); server memvalidasi ulang seluruh isi biner. */
    upload: protectedProcedure
      .input(
        z.object({
          data: z
            .string()
            .max(MAX_BASE64)
            .regex(/^[A-Za-z0-9+/]+={0,2}$/),
        })
      )
      .mutation(({ ctx, input }) => svc.upload(ctx.user.id, input.data)),
  });
}

@Injectable()
export class MediaRouter {
  readonly router: ReturnType<typeof createMediaRouter>;

  constructor(@Inject(MediaService) svc: MediaService) {
    this.router = createMediaRouter(svc);
  }
}
