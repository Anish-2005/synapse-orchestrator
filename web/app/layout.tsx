import type { Metadata, Viewport } from "next";

import { AppBackground } from "@/components/AppBackground";
import "@fontsource-variable/inter";
import "./globals.css";
import "./operations.css";
import "./account.css";

export const metadata: Metadata = {
  title: { default: "Synapse", template: "%s | Synapse" },
  description:
    "Plan, run, and review multi-agent workflows in Synapse.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f2ee" },
    { media: "(prefers-color-scheme: dark)", color: "#19181b" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var saved = localStorage.getItem('synapse-theme');
                var t = saved === 'dark' || saved === 'light' ? saved :
                  (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
                document.documentElement.setAttribute('data-theme', t);
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body>
        <AppBackground />
        {children}
      </body>
    </html>
  );
}
