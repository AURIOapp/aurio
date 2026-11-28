import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "AURIO — The Agentic Finance Stack",
  description:
    "AURIO is the agentic finance stack: an immersive environment for market intelligence, auditable agent runs and controlled deployment.",
  applicationName: "AURIO",
  keywords: [
    "AURIO",
    "agentic finance",
    "autonomous agents",
    "onchain intelligence",
    "agent runtime",
    "market intelligence",
    "pre-release",
  ],
  icons: {
    icon: "/icon.svg",
  },
  openGraph: {
    title: "AURIO — The Agentic Finance Stack",
    description:
      "Market intelligence, an auditable agent runtime and controlled deployment. AURIO is pre-release.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f2f1ec",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
