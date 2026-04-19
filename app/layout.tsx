import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lumen AI ETF",
  description:
    "Real-time Hong Kong ETF performance dashboard powered by AI and human fund manager collaboration.",
  applicationName: "Lumen ETF",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Lumen ETF",
  },
  icons: {
    apple: "/apple-icon",
  },
};

export const viewport: Viewport = {
  themeColor: "#060d1a",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
