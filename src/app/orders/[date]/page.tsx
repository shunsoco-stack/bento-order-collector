"use client";

import { notFound, useParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { DataReady } from "@/components/collector-provider";
import { DailyOrdersScreen } from "@/components/orders/daily-orders-screen";
import { isDate } from "@/lib/dates";

function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export default function DailyOrdersPage() {
  const params = useParams<{ date: string }>();
  const isClient = useIsClient();

  if (!isClient) {
    return null;
  }

  const date = String(params.date ?? "");
  if (!isDate(date)) {
    notFound();
  }

  return (
    <DataReady>
      <DailyOrdersScreen key={date} date={date} />
    </DataReady>
  );
}
