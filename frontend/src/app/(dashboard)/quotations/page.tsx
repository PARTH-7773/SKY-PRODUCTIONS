import type { Metadata } from "next";
import { Suspense } from "react";
import { QuotationsPage } from "@/features/quotations/quotations-page";
import { LoadingState } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Quotations",
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingState rows={6} />}>
      <QuotationsPage />
    </Suspense>
  );
}
