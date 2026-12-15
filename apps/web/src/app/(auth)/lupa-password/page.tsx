import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/modules/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Lupa password" };

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
