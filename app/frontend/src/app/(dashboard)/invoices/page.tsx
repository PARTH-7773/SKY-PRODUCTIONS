import type { Metadata } from "next";
import { Suspense } from "react";
import { InvoicesPage } from "@/features/invoices/invoices-page";
import { LoadingState } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Invoices",
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingState rows={6} />}>
      <InvoicesPage />
    </Suspense>
  );
}
