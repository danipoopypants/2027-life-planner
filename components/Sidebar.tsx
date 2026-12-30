"use client";

import SidebarMiniPlayer from "./SidebarMiniPlayer";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useSupabaseClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  LayoutList,
  Target,
  Calendar,
  Flame,
  Dumbbell,
  BookOpen,
  FolderOpen,
  Edit,
  Settings,
  LogOut,
  Menu,
  X,
  Sparkles,
  Video,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

const NAV_LINKS = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Planner", href: "/planner", icon: LayoutList },
  { name: "Goals", href: "/goals", icon: Target },
  { name: "Calendar", href: "/calendar", icon: Calendar },
  { name: "Meetings", href: "/meetings", icon: Video },
  { name: "Habits", href: "/habits", icon: Flame },
  { name: "Health", href: "/gym", icon: Dumbbell },
  { name: "Study Hub", href: "/study", icon: BookOpen },
  { name: "My Resources", href: "/resources", icon: FolderOpen },
  { name: "Journal", href: "/journal", icon: Edit },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  if (pathname === "/login") return null;

  const supabase = useSupabaseClient();

  // SSR-safe: initialize to false on both server and client, then sync the
  // real breakpoint after mount to avoid a hydration mismatch.
  const [isDesktop, setIsDesktop] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const savedCollapsed = window.localStorage.getItem("planner2027_sidebar_collapsed");
    if (savedCollapsed === "true") setCollapsed(true);
    const mq = window.matchMedia("(min-width: 768px)");
    setIsDesktop(mq.matches);
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    router.push("/login");
  }

  function toggleCollapsed(next: boolean) {
    setCollapsed(next);
    window.localStorage.setItem("planner2027_sidebar_collapsed", String(next));
    window.dispatchEvent(new CustomEvent("sidebar:collapsed", { detail: next }));
  }

  const isDashboard = pathname === "/dashboard";

  // On /dashboard: a sleek floating menu button that opens an off-canvas drawer.
  if (isDashboard) {
    return (
      <>
        <SidebarMiniPlayer />
          <button
          onClick={() => setIsOpen(true)}
          aria-label="Open menu"
          className="fixed left-4 bottom-4 z-50 flex h-12 w-12 items-center justify-center rounded-full border border-cyan-200/20 bg-[#0D3B44]/80 backdrop-blur-md text-white shadow-xl hover:bg-[#0D3B44]/95 hover:scale-105 transition-all"
        >
          <Sparkles size={20} strokeWidth={2} />
        </button>

        <motion.aside
          className="fixed inset-y-0 left-0 z-40 w-72 text-white"
          animate={{
            x: isOpen ? 0 : "-100%",
          }}
          transition={{ type: "spring", stiffness: 300, damping: 26 }}
          initial={{ x: "-100%" }}
        >
          <div className="flex h-full flex-col">
            <div className="flex h-16 shrink-0 items-center gap-3 px-5 py-3 border-b border-white/10 bg-[#0D3B44]/90 backdrop-blur">
              <span className="text-xl font-bold tracking-tight">Planner 2027</span>
            </div>
            <nav className="flex-1 px-3.5 py-2 flex flex-col gap-2.5 overflow-y-auto">
              {NAV_LINKS.map((link) => {
                const Icon = link.icon;
                const active = pathname === link.href;
                return (
                  <Link key={link.href} href={link.href} className="block">
                    <motion.div
                      whileHover={{
                        backgroundColor: active ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.1)",
                        borderRadius: "0.5rem",
                      }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setIsOpen(false)}
                      className={`rounded-full px-4 py-2.5 flex items-center gap-3 cursor-pointer backdrop-blur-md transition-all duration-200 ${ active ? "bg-white border border-white text-[#183830] shadow-[0_6px_20px_rgba(255,255,255,0.28)]" : "bg-gradient-to-r from-sky-100/[0.15] to-cyan-100/[0.08] border border-cyan-100/25 text-white/90 hover:from-sky-100/[0.24] hover:to-cyan-100/[0.14] hover:border-cyan-100/45 hover: shadow-sm" }`}
                    >
                      <Icon className={active ? "text-koi" : "text-cyan-300/50"} size={20} />
                      <span className={`text-sm font-medium ${active ? "font-semibold" : ""}`}>
                        {link.name}
                      </span>
                    </motion.div>
                  </Link>
                );
              })}
            </nav>
            <div className="shrink-0 p-4 border-t border-white/10">
              <motion.button
                whileHover={{ background: "white/10" }}
                whileTap={{ scale: 0.96 }}
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 rounded-md border border-white/20 bg-white/10 px-3 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition-colors"
              >
                <LogOut size={18} strokeWidth={2} />
                <span>Sign Out</span>
              </motion.button>
            </div>
            <div className="pt-4 px-5 text-[10px] text-cyan-300/50">
              Koi Pond • Emerald-Teal
            </div>
          </div>
          {isOpen && (
            <motion.div
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 z-39 bg-black/40 backdrop-blur-sm"
            />
          )}
        </motion.aside>
      </>
    );
  }

  // Non-dashboard routes: existing full sidebar on desktop, mobile drawer below.
  return (
    <>
      {isDesktop && collapsed && (
        <button
          type="button"
          onClick={() => toggleCollapsed(false)}
          title="Show sidebar"
          className="fixed left-4 top-4 z-50 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#0D3B44]/85 backdrop-blur-md px-3.5 py-2 text-xs font-semibold text-white shadow-xl hover:bg-[#0D3B44] transition cursor-pointer"
        >
          <PanelLeftOpen className="w-4 h-4 text-amber-200" />
          <span>Menu</span>
        </button>
      )}
      {!isDesktop && !isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          aria-label="Open menu"
          className="fixed left-4 bottom-4 z-50 flex h-10 w-10 items-center justify-center rounded-lg border border-sand/50 bg-white/10 text-white shadow-md hover:bg-terracotta hover:text-white transition-colors md:hidden"
        >
          <Menu size={20} strokeWidth={2} />
        </button>
      )}

      <motion.aside
        className="fixed inset-y-0 left-0 z-40 w-64 text-white"
        animate={{
          x: isDesktop ? (collapsed ? "-100%" : 0) : isOpen ? 0 : "-100%",
        }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
        initial={{ x: isDesktop && !collapsed ? 0 : "-100%" }}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 shrink-0 items-center justify-between gap-2 px-5 py-3 border-b border-cyan-100/20">
            <span className="text-xl font-bold tracking-tight">Planner 2027</span>
            {isDesktop && (
              <button
                type="button"
                onClick={() => toggleCollapsed(true)}
                title="Hide sidebar"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition cursor-pointer"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>
          <nav className="flex-1 px-3.5 py-2 flex flex-col gap-2.5 overflow-y-auto">
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              const active = pathname === link.href;
              return (
                <Link key={link.href} href={link.href} className="block">
                  <motion.div
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      if (!isDesktop) setIsOpen(false);
                    }}
                    className={`rounded-full px-4 py-2.5 flex items-center gap-3 cursor-pointer backdrop-blur-md transition-all duration-200 ${
                        active
                          ? "bg-white border border-white text-[#183830] shadow-[0_6px_20px_rgba(255,255,255,0.28)]"
                          : "bg-gradient-to-r from-sky-100/[0.15] to-cyan-100/[0.08] border border-cyan-100/25 text-white/90 hover:from-sky-100/[0.24] hover:to-cyan-100/[0.14] hover:border-cyan-100/45 hover:text-white shadow-sm"
                      }`}
                  >
                    <Icon className={active ? "text-[#183830]" : "text-white/65"} size={20} />
                    <span className={`text-sm font-medium ${active ? "font-semibold" : ""}`}>
                      {link.name}
                    </span>
                  </motion.div>
                </Link>
              );
            })}
          </nav>
          <div className="shrink-0 p-4 border-t border-cyan-200/20"><SidebarMiniPlayer />
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 rounded-md border border-white bg-white px-3 py-2.5 text-sm font-semibold text-[#183830] hover:bg-sky-50 shadow-lg transition-colors"
            >
              <LogOut size={18} strokeWidth={2} />
              <span>Sign Out</span>
            </motion.button>
          </div>
        </div>
        {!isDesktop && (
          <motion.button
            onClick={() => setIsOpen(false)}
            className="absolute left-1/2 -top-3 z-50 flex -translate-x-1/2 items-center rounded-full border border-sand/50 bg-white/10/90 px-3 py-1.5 text-xs font-medium text-white shadow-lg"
          >
            <X size={14} strokeWidth={2} />
            <span className="ml-1.5">Close</span>
          </motion.button>
        )}
      </motion.aside>

      {!isDesktop && isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-39 bg-black/20 backdrop-blur-sm md:hidden"
        />
      )}
    </>
  );
}
