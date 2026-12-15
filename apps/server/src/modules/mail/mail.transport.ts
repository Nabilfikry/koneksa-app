import nodemailer, { type SendMailOptions } from "nodemailer";
import type { AppEnv } from "../../config/env.js";

/** Token DI untuk pengirim SMTP; bernilai `null` saat MAIL_TRANSPORT=log. */
export const MAIL_TRANSPORTER = Symbol("MAIL_TRANSPORTER");

/** Bagian transporter Nodemailer yang dipakai MailService (mudah diganti di pengujian). */
export interface MailTransporter {
  sendMail(message: SendMailOptions): Promise<unknown>;
  verify(): Promise<unknown>;
}

type SmtpEnv = Pick<
  AppEnv,
  "MAIL_TRANSPORT" | "SMTP_HOST" | "SMTP_PORT" | "SMTP_USER" | "SMTP_PASS"
>;

export function smtpOptions(env: SmtpEnv) {
  // Port 465 memakai TLS sejak awal; port lain (587) wajib naik ke TLS lewat STARTTLS.
  const secure = env.SMTP_PORT === 465;
  const gmail = env.SMTP_HOST === "smtp.gmail.com";
  return {
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure,
    requireTLS: !secure,
    auth: {
      user: env.SMTP_USER,
      // Google menampilkan App Password berkelompok empat huruf; spasinya bukan bagian password.
      pass: gmail ? env.SMTP_PASS?.replace(/\s+/g, "") : env.SMTP_PASS,
    },
    // Pendaftaran menunggu email terkirim; jangan menggantung lama jika SMTP bermasalah.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  };
}

export function createMailTransporter(env: SmtpEnv): MailTransporter | null {
  return env.MAIL_TRANSPORT === "smtp" ? nodemailer.createTransport(smtpOptions(env)) : null;
}
