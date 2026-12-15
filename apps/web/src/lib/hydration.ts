"use client";

import { useSyncExternalStore } from "react";
import {
  useQuery,
  type DefaultError,
  type QueryKey,
  type UseQueryOptions,
  type UseQueryResult,
} from "@tanstack/react-query";

const noopSubscribe = () => () => {};

/**
 * `false` saat SSR dan render hydration pertama, `true` sesudahnya. Pada navigasi di sisi
 * client (tanpa hydration) langsung `true`, jadi tidak ada kedipan tambahan.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

/**
 * `useQuery` yang aman untuk hydration. AppShell mengisi cache di background
 * (`useBackgroundPrefetch`), dan segmen halaman di dalam `<Suspense>` bisa ter-hydrate
 * setelah data itu tiba. Tanpa penjaga ini render pertama di browser sudah berisi data
 * sementara HTML server masih skeleton, sehingga React melempar hydration mismatch.
 * Render hydration pertama dibuat identik dengan hasil SSR (pending), lalu data dari cache
 * langsung dipakai pada render berikutnya tanpa request tambahan.
 */
export function useHydratedQuery<
  TQueryFnData = unknown,
  TError = DefaultError,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey,
>(options: UseQueryOptions<TQueryFnData, TError, TData, TQueryKey>): UseQueryResult<TData, TError> {
  const hydrated = useHydrated();
  const query = useQuery(options);
  if (hydrated) return query;
  return {
    ...query,
    data: undefined,
    error: null,
    status: "pending",
    fetchStatus: "fetching",
    isPending: true,
    isLoading: true,
    isFetching: true,
    isSuccess: false,
    isError: false,
    isLoadingError: false,
    isRefetchError: false,
    isRefetching: false,
    isPlaceholderData: false,
    isFetched: false,
    isFetchedAfterMount: false,
    dataUpdatedAt: 0,
  } as UseQueryResult<TData, TError>;
}
