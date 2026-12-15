export interface MailContent {
  subject: string;
  text: string;
  link?: string;
  /** Teks tombol untuk `link`. */
  linkLabel?: string;
}

/** Nama pengguna berasal dari input publik, jadi semua teks wajib di-escape. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderText(mail: MailContent): string {
  return [mail.text, mail.link, "KONEKSA"].filter(Boolean).join("\n\n");
}

/** Gaya inline karena banyak klien email mengabaikan stylesheet. */
export function renderHtml(mail: MailContent): string {
  const link = mail.link ? escapeHtml(mail.link) : "";
  const action = link
    ? `<p style="margin:24px 0"><a href="${link}" style="display:inline-block;padding:12px 24px;border-radius:8px;background:#0b6bcb;color:#ffffff;font-weight:bold;text-decoration:none">${escapeHtml(mail.linkLabel ?? "Buka tautan")}</a></p>
<p style="margin:0;font-size:13px;color:#5a6a85">Jika tombol tidak berfungsi, salin tautan ini ke browser:<br><a href="${link}" style="color:#0b6bcb;word-break:break-all">${link}</a></p>`
    : "";
  return `<!doctype html>
<html lang="id">
<body style="margin:0;padding:24px;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#2a3547">
<div style="max-width:520px;margin:0 auto;padding:32px;border-radius:12px;background:#ffffff">
<p style="margin:0 0 16px;font-size:18px;font-weight:bold">KONEKSA</p>
<h1 style="margin:0 0 12px;font-size:20px">${escapeHtml(mail.subject)}</h1>
<p style="margin:0;font-size:15px;line-height:1.6">${escapeHtml(mail.text)}</p>
${action}
</div>
</body>
</html>`;
}
