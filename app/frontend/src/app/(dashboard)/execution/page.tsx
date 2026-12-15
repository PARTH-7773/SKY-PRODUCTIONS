import type { Metadata } from "next";
import { Suspense } from "react";
import { ExecutionPage } from "@/features/execution/execution-page";
import { LoadingState } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Execution",
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingState rows={6} />}>
      <ExecutionPage />
    </Suspense>
  );
}
