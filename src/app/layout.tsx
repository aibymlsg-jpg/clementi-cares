import type { Metadata, Viewport } from "next";
import "./globals.css";
import { TimebankProvider } from "@/context/TimebankProvider";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Clementi Cares (TBC) · Intergenerational TimeBank",
  description:
    "Hyper-local timebanking platform for intergenerational care in Clementi. 1 HP credit = 1 hour.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Clementi Cares",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // No maximumScale: seniors must be able to pinch-zoom (WCAG 1.4.4).
  viewportFit: "cover",
  themeColor: "#facc15",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <TimebankProvider>
          <AppShell>{children}</AppShell>
        </TimebankProvider>
      </body>
    </html>
  );
}
