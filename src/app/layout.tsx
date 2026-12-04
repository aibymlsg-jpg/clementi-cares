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
    icon: "/icons/icon-192.svg",
    apple: "/icons/icon-192.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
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
