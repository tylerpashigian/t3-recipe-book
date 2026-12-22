"use client";

import { useEffect } from "react";
import toast from "react-hot-toast";

export default function AuthToastHandler() {
  useEffect(() => {
    // Show the confirmation only after the toaster has subscribed.
    const url = new URL(window.location.href);
    if (
      url.pathname === "/auth/login" &&
      url.searchParams.get("verified") === "1"
    ) {
      url.searchParams.delete("verified");
      window.history.replaceState(window.history.state, "", url);
      toast.success("Email verified. Sign in to continue.");
    }
    if (sessionStorage.getItem("forked-upgraded")) {
      sessionStorage.removeItem("forked-upgraded");
      toast.success(
        "Account upgraded. Sign in with your email and existing password next time.",
      );
    }
  }, []);
  return null;
}
