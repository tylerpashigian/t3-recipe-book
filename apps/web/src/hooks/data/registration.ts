"use client";

import { useRef } from "react";
import { register as registerAccount } from "~/service/auth-service";

export function useRegistration() {
  const inFlight = useRef(false);

  async function register(credentials: Parameters<typeof registerAccount>[0]) {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      return await registerAccount(credentials);
    } finally {
      inFlight.current = false;
    }
  }

  return { register };
}
