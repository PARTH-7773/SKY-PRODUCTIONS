import type { Metadata } from "next";
import { EquipmentPage } from "@/features/equipment/equipment-page";

export const metadata: Metadata = {
  title: "Equipment & Inventory",
};

export default function Page() {
  return <EquipmentPage />;
}
