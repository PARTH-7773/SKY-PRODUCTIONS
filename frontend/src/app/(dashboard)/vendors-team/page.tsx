import type { Metadata } from "next";
import { VendorsTeamPage } from "@/features/vendors-team/vendors-team-page";

export const metadata: Metadata = {
  title: "Vendors & Team",
};

export default function Page() {
  return <VendorsTeamPage />;
}
