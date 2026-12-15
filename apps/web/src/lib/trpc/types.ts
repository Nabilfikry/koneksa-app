import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "server/contract";

/** Tipe hasil & input procedure; dipakai sebagai pengganti DTO tulisan tangan di web. */
export type RouterOutputs = inferRouterOutputs<AppRouter>;
export type RouterInputs = inferRouterInputs<AppRouter>;
