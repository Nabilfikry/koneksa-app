import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SendMailOptions } from "nodemailer";
import { loadEnv } from "../src/config/env.js";
import { MailService } from "../src/modules/mail/mail.service.js";
import {
  createMailTransporter,
  smtpOptions,
  type MailTransporter,
} from "../src/modules/mail/mail.transport.js";

const smtp = {
  MAIL_TRANSPORT: "smtp",
  SMTP_USER: "akun@gmail.com",
  SMTP_PASS: "abcd efgh ijkl mnop",
};
const mail = {
  to: "budi@koneksa.test",
  subject: "Verifikasi email akun KONEKSA",
  text: "Halo <b>Budi</b>, buka tautan berikut.",
  link: "http://localhost:3000/api/auth/verify-email?token=abc&callbackURL=%2Fverifikasi-email",
  linkLabel: "Verifikasi email",
};

describe("Pengiriman email", () => {
  it("memakai Gmail dengan STARTTLS dan membuang spasi App Password", () => {
    const options = smtpOptions(loadEnv(smtp));
    assert.equal(options.host, "smtp.gmail.com");
    assert.equal(options.port, 587);
    assert.equal(options.secure, false);
    assert.equal(options.requireTLS, true);
    assert.equal(options.auth.pass, "abcdefghijklmnop");
    assert.equal(smtpOptions(loadEnv({ ...smtp, SMTP_PORT: "465" })).secure, true);
  });

  it("menolak mode smtp tanpa kredensial", () => {
    assert.throws(() => loadEnv({ MAIL_TRANSPORT: "smtp" }), /SMTP_USER dan SMTP_PASS/);
    assert.throws(() => loadEnv({ ...smtp, SMTP_PASS: "" }), /SMTP_USER dan SMTP_PASS/);
  });

  it("mode log tidak membuat transporter dan menyimpan tautan di outbox", async () => {
    assert.equal(createMailTransporter(loadEnv({})), null);
    const service = new MailService(null);
    await service.send(mail);
    assert.equal(service.isDevOutbox, true);
    assert.equal(service.listOutbox(mail.to)[0]?.link, mail.link);
  });

  it("mode smtp mengirim teks + HTML yang di-escape tanpa menyimpan tautan", async () => {
    const sent: SendMailOptions[] = [];
    const fake: MailTransporter = {
      sendMail: async (message) => sent.push(message),
      verify: async () => true,
    };
    const service = new MailService(fake);
    await service.send(mail);
    assert.equal(sent.length, 1);
    assert.deepEqual(sent[0]?.to, { name: "", address: mail.to });
    assert.ok(String(sent[0]?.text).includes(mail.link));
    const html = String(sent[0]?.html);
    assert.ok(html.includes("&lt;b&gt;Budi&lt;/b&gt;"));
    assert.ok(html.includes(`href="${mail.link.replace("&", "&amp;")}"`));
    assert.equal(service.listOutbox().length, 0);
  });

  it("meneruskan kegagalan SMTP ke pemanggil", async () => {
    const service = new MailService({
      sendMail: async () => {
        throw new Error("535 Authentication failed");
      },
      verify: async () => true,
    });
    await assert.rejects(() => service.send(mail), /Email gagal dikirim/);
  });
});
