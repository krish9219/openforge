import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "openforge — open-source AI code editor",
  description: "A minimal, self-hosted, browser-based AI pair-programmer for any folder.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="h-screen font-sans">{children}</body>
    </html>
  );
}
