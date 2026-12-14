import type { Metadata } from "next";
import { Suspense } from "react";
import { TournamentDetailPage } from "@/features/tournaments/tournament-detail-page";
import { LoadingState } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Tournament Detail",
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingState rows={7} />}>
      <TournamentDetailPage />
    </Suspense>
  );
}
