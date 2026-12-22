import { Analytics } from "@vercel/analytics/next";

import Navbar from "~/components/navigation/navbar";
import SessionIdentitySync from "~/components/session-identity-sync";
import ToastWrapper from "./ToastWrapper";
import AuthToastHandler from "./AuthToastHandler";
import { TRPCReactProvider } from "~/trpc/react";
import "~/styles/globals.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/dm-serif-display/400.css";

export default function RootLayout({
  // Layouts must accept a children prop.
  // This will be populated with nested layouts or pages
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>
        <Analytics />
        <SessionIdentitySync />
        <Navbar />
        <TRPCReactProvider>{children}</TRPCReactProvider>
        <ToastWrapper />
        <AuthToastHandler />
      </body>
    </html>
  );
}
