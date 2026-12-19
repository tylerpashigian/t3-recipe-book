import { toNextJsHandler } from "better-auth/next-js";
import { betterAuthServer } from "~/server/auth/config";

export const { GET, POST } = toNextJsHandler(betterAuthServer);
