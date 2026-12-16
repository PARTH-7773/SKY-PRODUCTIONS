import type { Metadata } from "next";
import { Suspense } from "react";
import { RequirementsPage } from "@/features/requirements/requirements-page";
import { LoadingState } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Requirements",
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingState rows={6} />}>
      <RequirementsPage />
    </Suspense>
  );
}
