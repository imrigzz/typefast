
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "typeFast — Typing Speed Test",
  description:
    "A minimal typing speed test. Improve your typing speed, accuracy, and consistency.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
