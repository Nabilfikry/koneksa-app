import type { Metadata } from "next";
import { ProfileView } from "@/modules/organization/ProfileView";

export const metadata: Metadata = { title: "Profil organisasi" };

export default function ProfilePage() {
  return <ProfileView />;
}
