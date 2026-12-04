import { Suspense } from "react";
import { ExchangesClient } from "@/components/ExchangesClient";

export default function ExchangesPage() {
  return (
    <Suspense fallback={<div className="h-48 rounded-2xl bg-white animate-pulse mt-2" />}>
      <ExchangesClient />
    </Suspense>
  );
}
