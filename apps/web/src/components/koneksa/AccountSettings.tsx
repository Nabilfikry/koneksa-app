"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, LogOut, Monitor, Save, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/koneksa/Field";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { PasswordInput } from "@/components/koneksa/PasswordInput";
import { StatusBadge } from "@/components/koneksa/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth/client";
import { formatDateTime } from "@/lib/format";
import { useMe } from "@/lib/me";
import { useTRPC } from "@/lib/trpc/client";

type SessionRow = {
  id: string;
  token: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  createdAt: Date;
  updatedAt: Date;
};

/** FR-01.2, FR-02.1, FR-02.2: profil akun, ganti password, dan sesi multi-perangkat. */
export function AccountSettings({ dashboardHref }: { dashboardHref: string }) {
  const user = useMe();
  const trpc = useTRPC();
  const qc = useQueryClient();
  const session = authClient.useSession();
  const [name, setName] = useState(user.name);
  const [savingName, setSavingName] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [savingPw, setSavingPw] = useState(false);
  const sessionsQ = useQuery({
    queryKey: ["auth", "sessions"],
    queryFn: async () => {
      const res = await authClient.listSessions();
      if (res.error) throw new Error("Gagal memuat sesi");
      return res.data as SessionRow[];
    },
  });
  const sessions = sessionsQ.data ?? null;
  const loadSessions = () => sessionsQ.refetch();
  const currentToken = session.data?.session.token;

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 3) return toast.error("Nama minimal 3 karakter.");
    setSavingName(true);
    const res = await authClient.updateUser({ name: name.trim() });
    setSavingName(false);
    if (res.error) return toast.error("Gagal menyimpan nama.");
    toast.success("Nama diperbarui.");
    // Nama di shell & dashboard dibaca dari cache auth.me; cukup invalidasi, tanpa reload halaman.
    void qc.invalidateQueries({ queryKey: trpc.auth.pathKey() });
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pw.next.length < 8) return toast.error("Password baru minimal 8 karakter.");
    if (pw.next !== pw.confirm) return toast.error("Konfirmasi password tidak sama.");
    setSavingPw(true);
    const res = await authClient.changePassword({
      currentPassword: pw.current,
      newPassword: pw.next,
      revokeOtherSessions: true,
    });
    setSavingPw(false);
    if (res.error) return toast.error("Password lama salah atau password baru tidak valid.");
    toast.success("Password diganti. Sesi di perangkat lain telah dicabut.");
    setPw({ current: "", next: "", confirm: "" });
    loadSessions();
  }

  async function revoke(token: string) {
    const res = await authClient.revokeSession({ token });
    if (res.error) return toast.error("Gagal mencabut sesi.");
    toast.success("Sesi dicabut.");
    loadSessions();
  }

  async function revokeOthers() {
    const res = await authClient.revokeOtherSessions();
    if (res.error) return toast.error("Gagal mencabut sesi lain.");
    toast.success("Semua sesi di perangkat lain dicabut.");
    loadSessions();
  }

  return (
    <>
      <PageHeader
        title="Pengaturan Akun"
        crumbs={[{ label: "Dashboard", href: dashboardHref }, { label: "Pengaturan Akun" }]}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Profil akun</CardTitle>
              <CardDescription>Role dan status akun tidak dapat diubah dari sini.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveName} className="flex flex-col gap-4">
              <Field id="acc-name" label="Nama">
                <Input
                  id="acc-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                />
              </Field>
              <Field id="acc-email" label="Email">
                <div className="flex items-center gap-2">
                  <Input id="acc-email" value={user.email} disabled />
                  <StatusBadge tone={user.emailVerified ? "success" : "warning"}>
                    {user.emailVerified ? "Terverifikasi" : "Belum"}
                  </StatusBadge>
                </div>
              </Field>
              <Button type="submit" loading={savingName} className="self-start">
                {!savingName ? <Save /> : null} Simpan
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Ganti password</CardTitle>
              <CardDescription>
                Butuh password lama. Sesi di perangkat lain akan dicabut.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={changePassword} className="flex flex-col gap-4">
              <Field id="pw-current" label="Password lama" required>
                <PasswordInput
                  id="pw-current"
                  autoComplete="current-password"
                  value={pw.current}
                  onChange={(e) => setPw({ ...pw, current: e.target.value })}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="pw-new" label="Password baru" required>
                  <PasswordInput
                    id="pw-new"
                    autoComplete="new-password"
                    value={pw.next}
                    onChange={(e) => setPw({ ...pw, next: e.target.value })}
                  />
                </Field>
                <Field id="pw-confirm" label="Ulangi" required>
                  <PasswordInput
                    id="pw-confirm"
                    autoComplete="new-password"
                    value={pw.confirm}
                    onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                  />
                </Field>
              </div>
              <Button
                type="submit"
                loading={savingPw}
                disabled={!pw.current || !pw.next}
                className="self-start"
              >
                {!savingPw ? <KeyRound /> : null} Ganti password
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Sesi aktif</CardTitle>
              <CardDescription>
                Login di perangkat baru membuat sesi terpisah tanpa mengakhiri sesi lain.
              </CardDescription>
            </div>
            {sessions && sessions.length > 1 ? (
              <Button variant="soft-error" size="sm" onClick={revokeOthers}>
                <LogOut /> Cabut sesi lain
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-3">
              {(sessions ?? []).map((s) => {
                const mobile = /mobile|android|iphone/i.test(s.userAgent ?? "");
                const isCurrent = s.token === currentToken;
                return (
                  <li
                    key={s.id}
                    className="flex items-center gap-3 rounded-xl border border-hairline p-3.5"
                  >
                    <span className="flex size-10 items-center justify-center rounded-full bg-lightprimary text-primary">
                      {mobile ? (
                        <Smartphone className="size-5" aria-hidden="true" />
                      ) : (
                        <Monitor className="size-5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">
                        {summarizeAgent(s.userAgent)}
                      </p>
                      <p className="text-xs text-ink-muted">Masuk {formatDateTime(s.createdAt)}</p>
                    </div>
                    {isCurrent ? (
                      <StatusBadge tone="success">Perangkat ini</StatusBadge>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => revoke(s.token)}>
                        Cabut
                      </Button>
                    )}
                  </li>
                );
              })}
              {sessions === null ? <li className="text-sm text-ink-muted">Memuat sesi…</li> : null}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function summarizeAgent(ua?: string | null) {
  if (!ua) return "Perangkat tidak dikenal";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad/.test(ua)
        ? "iOS"
        : /Mac OS/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return `${browser}${os ? ` · ${os}` : ""}`;
}
