import type { Metadata } from "next";
import { PendingPaymentsPage } from "@/features/pending-payments/pending-payments-page";

export const metadata: Metadata = {
  title: "Pending Payments",
};

export default function Page() {
  return <PendingPaymentsPage />;
}
