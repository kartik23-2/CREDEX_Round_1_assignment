import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.startsWith("http")
    ? process.env.NEXT_PUBLIC_APP_URL
    : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "TokenTrim by Meterline — Free LLM Cost Optimizer",
  description:
    "Describe your workload in plain English or fill the form to uncover model swaps, caching, batching, and routing savings in seconds. Free, no login.",
  openGraph: {
    title: "TokenTrim by Meterline — Free LLM Cost Optimizer",
    description:
      "Cut your LLM API bill without lowering quality. Deterministic cost math across 6 providers with zero login.",
    type: "website",
    siteName: "TokenTrim by Meterline",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenTrim by Meterline — Free LLM Cost Optimizer",
    description:
      "Cut your LLM API bill without lowering quality. Deterministic cost math across 6 providers with zero login.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
