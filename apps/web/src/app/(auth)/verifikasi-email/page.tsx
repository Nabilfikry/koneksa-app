import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyEmailView } from "@/modules/auth/VerifyEmailView";

export const metadata: Metadata = { title: "Verifikasi email" };

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailView />
    </Suspense>
  );
}
