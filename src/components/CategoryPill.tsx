import {
  BookOpen,
  Cpu,
  HeartHandshake,
  Home,
  Package,
  Sparkles,
  Truck,
} from "lucide-react";
import { SERVICE_CATEGORIES_META } from "@/lib/clementi/catalog";
import type { ServiceCategory } from "@/lib/types";

const CATEGORY_ICONS: Record<ServiceCategory, React.ComponentType<{ className?: string }>> = {
  "Home Help": Home,
  "Technology and Digital Help": Cpu,
  "Errands and Transportation": Truck,
  "Caregiving and Companionship": HeartHandshake,
  "Skills Sharing": BookOpen,
  "Item Sharing": Package,
  "Community Activities": Sparkles,
};

export function CategoryPill({ category }: { category: ServiceCategory }) {
  const meta = SERVICE_CATEGORIES_META.find((c) => c.id === category);
  const Icon = CATEGORY_ICONS[category] ?? HeartHandshake;

  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
        meta?.badgeClass ?? "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{category}</span>
    </span>
  );
}
