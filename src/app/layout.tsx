// PolyBTC — Root layout with dark theme, PWA support, providers
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "PolyBTC — 5-Min BTC Trading",
  description: "Trade Polymarket 5-minute BTC Up/Down markets. Mobile-first, real-time execution.",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "PolyBTC" },
  icons: { apple: "/icons/icon-192x192.png" },
};

export const viewport: Viewport = {
  themeColor: "#0a0b0d",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
      </head>
      <body className={`${inter.variable} ${jetbrains.variable} font-sans bg-[#0a0b0d] text-white antialiased`}>
        {children}
      </body>
    </html>
  );
}
