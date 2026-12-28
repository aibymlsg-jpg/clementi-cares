import { AdminConsole } from "@/components/admin/AdminConsole";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminConsole>{children}</AdminConsole>;
}
