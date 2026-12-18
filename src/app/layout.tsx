import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter_Tight, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const tight = Inter_Tight({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-tight", display: "swap" });
const jet = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-jet", display: "swap" });

export const metadata: Metadata = {
  title: "NodeMind — Wire live signals. Run the circuit.",
  description:
    "A dark signal-lab for AI workflows: drag twelve kinds of nodes — including real free live APIs (Open-Meteo weather, frankfurter.app currency, Wikipedia, keyless Pollinations LLM) — wire them, run the graph with per-node output, and export working LangGraph Python. No key, no card.",
  icons: { icon: "/logo.png", apple: "/logo.png" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${tight.variable} ${jet.variable}`}>
      <body>{children}</body>
    </html>
  );
}
