import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Commons Copilot",
  description: "A participant-facing coordination room for hackathon needs, offers, matches, and child spaces.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
