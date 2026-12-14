import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";

import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const deva = Noto_Sans_Devanagari({
  variable: "--font-deva",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nanded City AI — Property Customer Assistant",
  description: "Multilingual AI assistant for property bookings, payment schedules and receipts (demo environment).",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#feb454",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${deva.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
