import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChliLaufe",
  description: "Run more, together.",
  appleWebApp: { capable: true, title: "ChliLaufe", statusBarStyle: "default" },
  robots: { index: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white text-neutral-900">
        <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-5 pt-[calc(env(safe-area-inset-top)+1.75rem)] pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
          {children}
        </main>
      </body>
    </html>
  );
}
