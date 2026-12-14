import type { Metadata } from "next";
import { Suspense } from "react";
import { EnquiriesPage } from "@/features/enquiries/enquiries-page";
import { LoadingState } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Enquiries",
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingState />}>
      <EnquiriesPage />
    </Suspense>
  );
}
