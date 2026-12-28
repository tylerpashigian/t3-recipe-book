import {
  defaultShouldDehydrateQuery,
  QueryClient,
  QueryCache,
  MutationCache,
} from "@tanstack/react-query";
import SuperJSON from "superjson";

import { TRPCClientError } from "@trpc/client";
import type { AppRouter } from "~/server/api/root";

function isUnauthorized(error: unknown) {
  if (!(error instanceof TRPCClientError)) return false;
  const clientError = error as TRPCClientError<AppRouter>;
  return clientError.data?.code === "UNAUTHORIZED";
}

export const createQueryClient = (onUnauthorized?: () => void) => {
  const onError = (error: unknown) => {
    if (isUnauthorized(error)) onUnauthorized?.();
  };
  return new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        retry: (failures, error) =>
          typeof window !== "undefined" &&
          !isUnauthorized(error) &&
          failures < 3,
        staleTime: 30 * 1000,
      },
      dehydrate: {
        serializeData: SuperJSON.serialize,
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === "pending",
      },
      hydrate: {
        deserializeData: SuperJSON.deserialize,
      },
    },
  });
};
