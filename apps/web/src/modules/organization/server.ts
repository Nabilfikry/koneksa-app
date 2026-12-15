import "server-only";

import { cache } from "react";
import { notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpcClient } from "@/lib/trpc/server";

/** Profil publik UMKM untuk halaman detail; slug tak dikenal menampilkan halaman 404. */
export const loadUmkmProfile = cache(async (slug: string) => {
  const trpc = await createServerTrpcClient();
  try {
    return await trpc.directory.bySlug.query({ slug });
  } catch (err) {
    if (err instanceof TRPCClientError && err.data?.code === "NOT_FOUND") notFound();
    throw err;
  }
});
