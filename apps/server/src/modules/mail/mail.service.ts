import { Injectable, Logger } from "@nestjs/common";
import { env } from "../../config/env.js";

export interface OutboxMail {
  id: string;
  to: string;
  subject: string;
  text: string;
  link?: string;
  createdAt: Date;
}

/**
 * Transport email mode dev (MAIL_TRANSPORT=log): email ditulis ke log server dan
 * disimpan di outbox memori agar bisa dibuka lewat halaman /dev/outbox di web.
 * Provider nyata (Resend/SMTP) cukup ditambahkan di method `send`.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger("Mail");
  private readonly outbox: OutboxMail[] = [];

  async send(mail: Omit<OutboxMail, "id" | "createdAt">): Promise<void> {
    const entry: OutboxMail = { ...mail, id: crypto.randomUUID(), createdAt: new Date() };
    this.outbox.unshift(entry);
    this.outbox.length = Math.min(this.outbox.length, 50);
    // Tautan berisi token sekali pakai; hanya ditulis di log saat bukan produksi.
    if (env.NODE_ENV !== "production") {
      this.logger.log(`Email ke ${mail.to}: ${mail.subject}${mail.link ? `\n  ${mail.link}` : ""}`);
    } else {
      this.logger.warn(`MAIL_TRANSPORT=log aktif di produksi; email ke ${mail.to} tidak terkirim.`);
    }
  }

  /** Untuk halaman dev; diblokir di produksi oleh router. */
  listOutbox(to?: string): OutboxMail[] {
    return to ? this.outbox.filter((m) => m.to === to) : [...this.outbox];
  }

  /** Better Auth membentuk tautan dengan BETTER_AUTH_URL (server); ganti ke origin web. */
  toAppUrl(url: string): string {
    try {
      const u = new URL(url);
      const app = new URL(env.APP_URL);
      u.protocol = app.protocol;
      u.host = app.host;
      return u.toString();
    } catch {
      return url;
    }
  }
}
