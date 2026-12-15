import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/modules/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Atur ulang password" };

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
