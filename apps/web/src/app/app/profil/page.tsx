import type { Metadata } from "next";
import { ProfileView } from "./ProfileView";

export const metadata: Metadata = { title: "Profil organisasi" };

export default function ProfilePage() {
  return <ProfileView />;
}
