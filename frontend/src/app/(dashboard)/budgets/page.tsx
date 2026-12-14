import type { Metadata } from "next";
import { Suspense } from "react";
import { BudgetsPage } from "@/features/budgets/budgets-page";
import { LoadingState } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Budgets",
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingState rows={6} />}>
      <BudgetsPage />
    </Suspense>
  );
}
