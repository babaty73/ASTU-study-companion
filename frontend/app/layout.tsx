import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ASTU Study Companion",
  description: "Your private AI-powered study workspace",
  themeColor: "#f5f7fb",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
