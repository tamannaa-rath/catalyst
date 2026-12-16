import type { Metadata, Viewport } from "next";
import { Baloo_2, Noto_Sans_Devanagari, Nunito } from "next/font/google";
import "./globals.css";

const baloo = Baloo_2({ subsets: ["latin", "devanagari"], weight: ["600", "700", "800"], variable: "--font-baloo" });
const nunito = Nunito({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--font-nunito" });
// Nunito has no Hindi letters, so Hindi body text (the weekly report) falls back to this.
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "600", "700"], variable: "--font-deva" });

export const metadata: Metadata = {
  title: "Catalyst",
  description: "5 minutes a day. Keep your streak lit.",
};

export const viewport: Viewport = { themeColor: "#4B3FD6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${baloo.variable} ${nunito.variable} ${deva.variable}`}>
      <body>{children}</body>
    </html>
  );
}