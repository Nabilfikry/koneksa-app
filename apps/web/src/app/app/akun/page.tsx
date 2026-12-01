import type { Metadata } from "next";
import { AccountSettings } from "@/components/koneksa/AccountSettings";

export const metadata: Metadata = { title: "Pengaturan akun" };

export default function AccountPage() {
  return <AccountSettings dashboardHref="/app" />;
}
