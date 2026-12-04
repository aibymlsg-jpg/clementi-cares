"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, MessageCircle, Plus, UserRound, Users } from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";

export function BottomNav() {
  const pathname = usePathname();
  const { profile, exchanges } = useTimebank();

  const pendingConfirmCount = profile
    ? exchanges.filter(
        (e) => e.receiver_id === profile.id && e.status === "pending_confirmation"
      ).length
    : 0;

  const navClass = (active: boolean) =>
    `flex flex-col items-center justify-center gap-0.5 py-1.5 px-1.5 rounded-xl transition-colors ${
      active ? "text-care-700 font-extrabold" : "text-slate-500 hover:text-slate-900"
    }`;

  return (
    <nav
      aria-label="Primary Mobile Navigation"
      className="fixed bottom-0 inset-x-0 z-40 mx-auto max-w-md bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-nav pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 items-center h-16 px-2">
        <Link href="/" className={navClass(pathname === "/")}>
          <Home className="w-5 h-5" />
          <span className="text-[11px] leading-none">Community</span>
        </Link>

        <Link href="/explore" className={navClass(pathname === "/explore")}>
          <Users className="w-5 h-5" />
          <span className="text-[11px] leading-none">Explore</span>
        </Link>

        <Link href="/post" className="flex flex-col items-center justify-center -mt-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-transform active:scale-95 ${
              pathname === "/post"
                ? "bg-clementi-500 text-slate-950 ring-4 ring-clementi-200"
                : "bg-clementi-400 hover:bg-clementi-500 text-slate-950"
            }`}
          >
            <Plus className="w-6 h-6 stroke-[2.75]" />
          </div>
          <span className="text-[10px] mt-1 font-bold leading-none text-slate-700">Post</span>
        </Link>

        <Link href="/exchanges" className={`relative ${navClass(pathname === "/exchanges")}`}>
          <div className="relative">
            <MessageCircle className="w-5 h-5" />
            {pendingConfirmCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                {pendingConfirmCount}
              </span>
            )}
          </div>
          <span className="text-[11px] leading-none">Chats</span>
        </Link>

        <Link
          href="/profile"
          className={navClass(pathname === "/profile" || pathname === "/wallet")}
        >
          <UserRound className="w-5 h-5" />
          <span className="text-[11px] leading-none">Profile</span>
        </Link>
      </div>
    </nav>
  );
}
