import { Controller, Get, Inject, NotFoundException, Param, Res } from "@nestjs/common";
import type { FastifyReply } from "fastify";
import { MediaService } from "./media.service.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Penyajian gambar publik (tampil di direktori). Header dikunci agar tak bisa dieksekusi browser. */
@Controller("api/uploads")
export class MediaController {
  constructor(@Inject(MediaService) private readonly media: MediaService) {}

  @Get(":id")
  async serve(@Param("id") id: string, @Res() reply: FastifyReply) {
    if (!UUID.test(id)) throw new NotFoundException();
    const file = await this.media.read(id);
    if (!file) throw new NotFoundException();
    return reply
      .header("Content-Type", file.mime)
      .header("Content-Length", file.data.length)
      .header("X-Content-Type-Options", "nosniff")
      .header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox")
      .header("Content-Disposition", "inline")
      .header("Cross-Origin-Resource-Policy", "cross-origin")
      .header("Cache-Control", "public, max-age=31536000, immutable")
      .send(file.data);
  }
}
