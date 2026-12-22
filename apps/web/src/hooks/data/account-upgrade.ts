"use client";
import { useId } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getUpgradeStatus,
  sendUpgradeCode,
  confirmUpgradeCode,
  type UpgradeStatus,
} from "~/service/account-upgrade-service";

export function useAccountUpgrade() {
  const client = useQueryClient();
  // Never resume a previous mount's challenge from the browser cache.
  const queryKey = ["account-upgrade", useId()] as const;
  const status = useQuery({
    queryKey,
    queryFn: ({ signal }) => getUpgradeStatus(signal),
    gcTime: 0,
    retry: false,
    networkMode: "always",
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  function updateStatus(value: UpgradeStatus | null) {
    client.setQueryData(queryKey, value);
  }
  const send = useMutation({
    mutationFn: sendUpgradeCode,
    retry: false,
    gcTime: 0,
    networkMode: "always",
    onSuccess: updateStatus,
  });
  // Keep the one-time code out of mutation variables.
  async function confirm(code: string) {
    const result = await confirmUpgradeCode(code);
    if (!result) updateStatus(null);
    return !!result;
  }
  return { status, send, confirm };
}
