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
  title: "Mayhem Notes — League builds and augments for Windows",
  description:
    "Free Windows companion for ARAM Mayhem and Summoner's Rift. Live builds, augment grades and your own notes. No account needed.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "512x512" }],
  },
  openGraph: {
    title: "Mayhem Notes — League builds and augments for Windows",
    description:
      "Free Windows companion for ARAM Mayhem and Summoner's Rift. Live builds, augment grades and your own notes. No account needed.",
    type: "website",
    images: [{ url: "/og.jpg", width: 1200, height: 630, type: "image/jpeg" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mayhem Notes — League builds and augments for Windows",
    description:
      "Free Windows companion for ARAM Mayhem and Summoner's Rift. Live builds, augment grades and your own notes. No account needed.",
    images: ["/og.jpg"],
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
          content="Mayhem Notes — League builds and augments for Windows"
        />
        <meta
          property="og:description"
          content="Free Windows companion for ARAM Mayhem and Summoner's Rift. Live builds, augment grades and your own notes. No account needed."
        />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content="Mayhem Notes — League builds and augments for Windows"
        />
        <meta
          name="twitter:description"
          content="Free Windows companion for ARAM Mayhem and Summoner's Rift. Live builds, augment grades and your own notes. No account needed."
        />
        <meta name="twitter:image" content="/og.jpg" />
        <meta name="theme-color" content="#0B0D12" />
      </head>
      <body>{children}</body>
    </html>
  );
}
