import { DataReady } from "@/components/collector-provider";
import { HomeScreen } from "@/components/home-screen";

export default function HomePage() {
  return (
    <DataReady>
      <HomeScreen />
    </DataReady>
  );
}
