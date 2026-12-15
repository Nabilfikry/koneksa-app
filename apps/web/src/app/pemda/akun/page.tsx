import type { Metadata } from "next";
import { AccountSettings } from "@/modules/auth/AccountSettings";

export const metadata: Metadata = { title: "Pengaturan akun" };

export default function PemdaAccountPage() {
  return <AccountSettings dashboardHref="/pemda" />;
}
