import type { ReactNode } from "react";
import WithNavBar from "~/components/navigation/with-navbar";

export default function AuthCardLayout({ children }: { children: ReactNode }) {
  return (
    <WithNavBar classes="flex flex-col">
      <main className="mx-auto w-full max-w-md px-6 py-10">{children}</main>
    </WithNavBar>
  );
}
