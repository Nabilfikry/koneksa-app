import { Inject, Injectable, Logger } from "@nestjs/common";
import { env } from "../../config/env.js";
import { renderHtml, renderText, type MailContent } from "./mail.template.js";
import { MAIL_TRANSPORTER, type MailTransporter } from "./mail.transport.js";

export interface OutboxMail extends MailContent {
  id: string;
  to: string;
  createdAt: Date;
}

/**
 * MAIL_TRANSPORT=smtp: email dikirim lewat SMTP (mis. Gmail + App Password).
 * MAIL_TRANSPORT=log: email ditulis ke log server dan disimpan di outbox memori agar
 * tautannya bisa dibuka dari halaman /verifikasi-email saat development.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger("Mail");
  private readonly outbox: OutboxMail[] = [];

  constructor(@Inject(MAIL_TRANSPORTER) private readonly transporter: MailTransporter | null) {}

  /** `true` bila email hanya dicatat di outbox dev dan tidak benar-benar dikirim. */
  get isDevOutbox(): boolean {
    return this.transporter === null;
  }

  /** Melempar error bila SMTP menolak, agar pemanggil bisa memberi tahu pengguna. */
  async send(mail: Omit<OutboxMail, "id" | "createdAt">): Promise<void> {
    if (this.transporter) {
      try {
        await this.transporter.sendMail({
          from: env.MAIL_FROM || `KONEKSA <${env.SMTP_USER}>`,
          to: { name: "", address: mail.to },
          subject: mail.subject,
          text: renderText(mail),
          html: renderHtml(mail),
        });
      } catch (err) {
        // Jangan menulis tautan ke log: isinya token sekali pakai.
        const reason = err instanceof Error ? err.message : String(err);
        this.logger.error(`Gagal mengirim "${mail.subject}" ke ${mail.to}: ${reason}`);
        throw new Error("Email gagal dikirim", { cause: err });
      }
      return;
    }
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
