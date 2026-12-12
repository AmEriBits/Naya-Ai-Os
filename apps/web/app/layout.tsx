import type { Metadata, Viewport } from "next";
import "./globals.css";
import ServiceWorkerRegistration from "@/app/ServiceWorkerRegistration";
import ThemeToggle from "@/components/ui/theme-toggle";

export const metadata: Metadata = {
  title: "GoShop — Household OS",
  description: "GoShop — a calmer way to run your household.",
  applicationName: "GoShop",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/brands/goshop-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#163B35",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Karla:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ThemeToggle />
        {children}
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
