import { DataReady } from "@/components/collector-provider";
import { OrdersScreen } from "@/components/orders/orders-screen";

export default function OrdersPage() {
  return (
    <DataReady>
      <OrdersScreen />
    </DataReady>
  );
}
