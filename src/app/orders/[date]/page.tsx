import { notFound } from "next/navigation";
import { DataReady } from "@/components/collector-provider";
import { DailyOrdersScreen } from "@/components/orders/daily-orders-screen";
import { isDate } from "@/lib/dates";

export default async function DailyOrdersPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;

  if (!isDate(date)) {
    notFound();
  }

  return (
    <DataReady>
      <DailyOrdersScreen key={date} date={date} />
    </DataReady>
  );
}
