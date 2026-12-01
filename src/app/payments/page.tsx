import { DataReady } from "@/components/collector-provider";
import { PaymentsScreen } from "@/components/payments/payments-screen";

export default function PaymentsPage() {
  return (
    <DataReady>
      <PaymentsScreen />
    </DataReady>
  );
}
