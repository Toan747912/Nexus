import type { Metadata, Viewport } from "next";
import { AppNavigation } from "@/core/components/app-navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Nexus", template: "%s | Nexus" },
  description: "LifeOS modular cho học tập và phát triển cá nhân.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body className="min-h-dvh bg-background text-foreground antialiased">
        <div className="min-h-dvh md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
          <AppNavigation />
          <main id="main-content" className="min-w-0 px-5 pb-28 pt-8 sm:px-8 md:px-10 md:pb-10 md:pt-10">{children}</main>
        </div>
      </body>
    </html>
  );
}
