import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Mayhem Notes — League builds & augment notes, minus the bloat",
  description:
    "Live guides for ARAM Mayhem, ARAM, and Summoner's Rift. Zero ads, open source, ~170 MB RAM.",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icon.svg" }],
  },
  metadataBase: undefined,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrains.variable}`}>
      <head>
        <meta
          property="og:title"
          content="Mayhem Notes — League builds & augment notes, minus the bloat"
        />
        <meta
          property="og:description"
          content="Live guides for ARAM Mayhem, ARAM, and Summoner's Rift. Zero ads, open source, ~170 MB RAM."
        />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content="Mayhem Notes — League builds & augment notes, minus the bloat"
        />
        <meta
          name="twitter:description"
          content="Live guides for ARAM Mayhem, ARAM, and Summoner's Rift. Zero ads, open source, ~170 MB RAM."
        />
        <meta name="twitter:image" content="/og.jpg" />
        <meta name="theme-color" content="#0B0D12" />
      </head>
      <body>{children}</body>
    </html>
  );
}
