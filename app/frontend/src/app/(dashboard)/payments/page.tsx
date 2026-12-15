import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentsPage } from "@/features/payments/payments-page";
import { LoadingState } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Payments",
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingState rows={6} />}>
      <PaymentsPage />
    </Suspense>
  );
}
