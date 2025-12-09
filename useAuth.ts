import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { TRPCClientError } from "@trpc/client";
import { useCallback, useEffect, useMemo } from "react";

type UseAuthOptions = {
  redirectOnUnauthenticated?: boolean;
  redirectPath?: string;
};

export function useAuth(options?: UseAuthOptions) {
  const { redirectOnUnauthenticated = false, redirectPath = getLoginUrl() } =
    options ?? {};
  const utils = trpc.useUtils();

  const meQuery = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: 0, // Always consider data stale to force refetch
  });

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      utils.auth.me.setData(undefined, null);
      await utils.auth.me.invalidate();
    },
  });

  const logout = useCallback(async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch (error: unknown) {
      if (
        error instanceof TRPCClientError &&
        error.data?.code === "UNAUTHORIZED"
      ) {
        // Already logged out on server
        utils.auth.me.setData(undefined, null);
        await utils.auth.me.invalidate();
        localStorage.removeItem('manus-runtime-user-info');
        document.cookie = 'testUser=; path=/; max-age=0';
        return;
      }
      throw error;
    } finally {
      utils.auth.me.setData(undefined, null);
      await utils.auth.me.invalidate();
      localStorage.removeItem('manus-runtime-user-info');
      document.cookie = 'testUser=; path=/; max-age=0';
    }
  }, [logoutMutation, utils]);

  const state = useMemo(() => {
    // Only save to localStorage if we have valid user data
    if (meQuery.data) {
      localStorage.setItem(
        "manus-runtime-user-info",
        JSON.stringify(meQuery.data)
      );
    } else if (meQuery.data === null) {
      // Explicitly clear localStorage when user is null
      localStorage.removeItem('manus-runtime-user-info');
    }
    return {
      user: meQuery.data ?? null,
      loading: meQuery.isLoading || logoutMutation.isPending,
      error: meQuery.error ?? logoutMutation.error ?? null,
      isAuthenticated: Boolean(meQuery.data),
    };
  }, [
    meQuery.data,
    meQuery.error,
    meQuery.isLoading,
    logoutMutation.error,
    logoutMutation.isPending,
  ]);

  // Refetch user on mount and when component updates
  useEffect(() => {
    const timer = setTimeout(() => {
      meQuery.refetch({ cancelRefetch: false });
    }, 100);
    return () => clearTimeout(timer);
  }, [meQuery]);

  useEffect(() => {
    if (!redirectOnUnauthenticated) return;
    if (meQuery.isLoading || logoutMutation.isPending) return;
    if (state.user) return;
    if (typeof window === "undefined") return;
    if (window.location.pathname === redirectPath) return;

    // Add small delay to ensure state is updated
    const timer = setTimeout(() => {
      window.location.href = redirectPath;
    }, 100);
    return () => clearTimeout(timer);
  }, [
    redirectOnUnauthenticated,
    redirectPath,
    logoutMutation.isPending,
    meQuery.isLoading,
    state.user,
  ]);

  return {
    ...state,
    refresh: async () => {
      await meQuery.refetch();
    },
    logout,
  };
}
