import type { Metadata } from "next";
import { AccountSettings } from "@/components/koneksa/AccountSettings";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Pengaturan akun" };

export default async function PemdaAccountPage() {
  const me = (await getMe())!;
  return <AccountSettings user={me} dashboardHref="/pemda" />;
}
