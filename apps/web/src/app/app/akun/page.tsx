import type { Metadata } from "next";
import { AccountSettings } from "@/modules/auth/AccountSettings";

export const metadata: Metadata = { title: "Pengaturan akun" };

export default function AccountPage() {
  return <AccountSettings dashboardHref="/app" />;
}
