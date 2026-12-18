import type { Metadata, Viewport } from "next";
import { Baloo_2, Noto_Sans_Devanagari, Nunito } from "next/font/google";
import "./globals.css";

const baloo = Baloo_2({ subsets: ["latin", "devanagari"], weight: ["600", "700", "800"], variable: "--font-baloo" });
const nunito = Nunito({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--font-nunito" });
// Nunito has no Hindi letters, so Hindi body text (the weekly report) falls back to this.
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "600", "700"], variable: "--font-deva" });

export const metadata: Metadata = {
  title: { default: "Catalyst", template: "%s · Catalyst" },
  description:
    "A 5-minute daily quiz for Indian schools. Teachers log a lesson in 30 seconds, children practise on the family phone, parents get a weekly report in English and Hindi.",
  applicationName: "Catalyst",
  robots: { index: false, follow: false }, // a demo with made-up data: keep it out of search results
};

// Making and checking questions with the AI can take a while. Allow up to 60 s (Vercel's free plan allows this).
export const maxDuration = 60;

export const viewport: Viewport = { themeColor: "#4B3FD6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${baloo.variable} ${nunito.variable} ${deva.variable}`}>
      <body>{children}</body>
    </html>
  );
}