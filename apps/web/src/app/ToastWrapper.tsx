// needed to persist toast notifications across server page navigations
"use client";

import { useEffect } from "react";
import toast, { Toaster } from "react-hot-toast";

const ToasterWrapper = () => {
  useEffect(() => {
    if (sessionStorage.getItem("forked-upgraded")) {
      sessionStorage.removeItem("forked-upgraded");
      toast.success(
        "Account upgraded. Sign in with your email and existing password next time.",
      );
    }
  }, []);
  return <Toaster position="bottom-right" />;
};

export default ToasterWrapper;
