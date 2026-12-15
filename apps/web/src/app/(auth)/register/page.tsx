import { RegisterForm } from "@/modules/auth/RegisterForm";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ peran?: string | string[] }>;
}) {
  const { peran } = await searchParams;
  const role = peran === "mitra" ? "mitra" : "umkm";
  return <RegisterForm key={role} defaultRole={role} />;
}
