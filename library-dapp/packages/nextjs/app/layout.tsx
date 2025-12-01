// app/layout.tsx
"use client";
import "@rainbow-me/rainbowkit/styles.css";
import "@scaffold-ui/components/styles.css";
import { WagmiProviders } from "../components/WagmiProviders";
import "~~/styles/globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning>
      <body>
        <WagmiProviders>{children}</WagmiProviders>
      </body>
    </html>
  );
}
