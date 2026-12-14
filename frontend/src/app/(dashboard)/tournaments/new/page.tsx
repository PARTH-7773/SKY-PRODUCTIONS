import type { Metadata } from "next";
import { Suspense } from "react";
import { NewTournamentPage } from "@/features/tournaments/new-tournament-page";
import { LoadingState } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Create Tournament",
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingState />}>
      <NewTournamentPage />
    </Suspense>
  );
}
