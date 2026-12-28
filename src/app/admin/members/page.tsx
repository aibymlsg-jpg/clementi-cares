import { Suspense } from "react";
import { MembersManager } from "@/components/admin/MembersManager";

export default function AdminMembersPage() {
  return (
    <Suspense fallback={<p className="py-10 text-center text-sm text-slate-500">Loading members…</p>}>
      <MembersManager />
    </Suspense>
  );
}
