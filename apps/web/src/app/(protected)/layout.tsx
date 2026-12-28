import type { ReactNode } from "react";
import { AuthGuard } from "~/components/auth-guard";

// Server components must still authorize protected reads with requireUser().
export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
