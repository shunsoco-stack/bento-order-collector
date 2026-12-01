import type { Metadata } from "next";
import { DataReady } from "@/components/collector-provider";
import { MenusScreen } from "@/components/menus-screen";

export const metadata: Metadata = { title: "メニュー" };

export default function MenusPage() {
  return (
    <DataReady>
      <MenusScreen />
    </DataReady>
  );
}
