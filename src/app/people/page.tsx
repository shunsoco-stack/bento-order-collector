import type { Metadata } from "next";
import { DataReady } from "@/components/collector-provider";
import { PeopleScreen } from "@/components/people-screen";

export const metadata: Metadata = { title: "メンバー" };

export default function PeoplePage() {
  return (
    <DataReady>
      <PeopleScreen />
    </DataReady>
  );
}
