import { Suspense } from "react";
import { CreditsPanel } from "@/components/admin/CreditsPanel";

export default function AdminCreditsPage() {
  return (
    <Suspense fallback={null}>
      <CreditsPanel />
    </Suspense>
  );
}
