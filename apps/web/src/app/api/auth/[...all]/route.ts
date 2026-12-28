import { toNextJsHandler } from "better-auth/next-js";
import { betterAuthServer } from "~/server/auth/server";

export const { GET, POST } = toNextJsHandler(betterAuthServer);
