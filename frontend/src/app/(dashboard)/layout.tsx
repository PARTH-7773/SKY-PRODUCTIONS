import type { ReactNode } from "react";
import { AppLayout } from "@/components/layout/app-layout";

export default function DashboardGroupLayout({ children }: { children: ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}
