import type { Metadata } from "next";
import { Shanti, Geist, Geist_Mono } from "next/font/google";

import "./globals.css";
import Shell from "@/components/Shell";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Life Planner 2027",
  description: "Your 2027 Life Planner and Study Hub",
};

const shantiFont = Shanti({ weight: "400", subsets: ["latin"], variable: "--font-calligraphy" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${shantiFont.variable} ${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className={`${shantiFont.className} min-h-full flex flex-col bg-cream text-espresso antialiased`}>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
