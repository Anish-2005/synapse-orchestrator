import type { Metadata, Viewport } from "next";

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
    { media: "(prefers-color-scheme: light)", color: "#f0eff5" },
    { media: "(prefers-color-scheme: dark)", color: "#10111a" },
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
      <body>{children}</body>
    </html>
  );
}
