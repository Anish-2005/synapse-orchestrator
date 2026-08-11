import type { Metadata, Viewport } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Synapse — Self-Architecting Agent Orchestration",
  description:
    "The Meta-Planner designs a bespoke agent team per task; the Critic scores results and re-architects the team on failure. Enterprise orchestration with live graph streaming.",
};

export const viewport: Viewport = {
  themeColor: "#07080d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
