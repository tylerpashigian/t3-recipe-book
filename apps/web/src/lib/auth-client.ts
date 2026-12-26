import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();
export const { useSession } = authClient;
export type Session = typeof authClient.$Infer.Session;
