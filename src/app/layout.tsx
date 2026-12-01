import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { CollectorProvider } from "@/components/collector-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "お弁当とりまとめ",
    template: "%s | お弁当とりまとめ",
  },
  description: "小さな職場のお弁当注文、店への連絡、代金の受け取りをまとめるデモです。",
};

export const viewport: Viewport = { themeColor: "#f7f6ef" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <CollectorProvider>
          <AppShell>{children}</AppShell>
        </CollectorProvider>
      </body>
    </html>
  );
}
