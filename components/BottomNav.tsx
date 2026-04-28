"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BarChart3, Settings, Mic } from "lucide-react";

const tabs = [
  { href: "/", icon: Home, label: "Today" },
  { href: "/history", icon: BarChart3, label: "History" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className="fixed bottom-0 left-0 right-0 z-50 bg-[#0A0A0A]/95 backdrop-blur-xl border-t border-[#1F1F1F]"
         style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
      <div className="max-w-lg mx-auto flex items-center justify-around h-[64px] relative">
        {tabs.map((tab) => {
          const isActive = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center gap-1 px-4 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39FF14] focus-visible:rounded-lg ${
                isActive ? "text-[#39FF14]" : "text-[#5A5A5A] hover:text-[#9A9A9A]"
              }`}
              aria-label={tab.label}
              aria-current={isActive ? "page" : undefined}
            >
              <tab.icon size={22} strokeWidth={isActive ? 2.5 : 1.5} />
              <span className="text-[10px] font-semibold tracking-wider uppercase">{tab.label}</span>
            </Link>
          );
        })}

        {/* Floating Mic Button with pulse animation */}
        <div className="absolute -top-[66px] left-1/2 -translate-x-1/2 w-[56px] h-[56px]">
          {/* Pulse ring 1 */}
          <div className="absolute inset-0 rounded-full bg-[#39FF14] animate-[mic-pulse_1.4s_ease-out_infinite]" />
          {/* Pulse ring 2 */}
          <div className="absolute inset-0 rounded-full bg-[#39FF14] animate-[mic-pulse-outer_1.4s_ease-out_infinite]" />
          <Link
            href="/log"
            aria-label="Record meal"
            className="absolute inset-0 rounded-full bg-[#39FF14] flex items-center justify-center shadow-[0_0_30px_rgba(57,255,20,0.4)] hover:shadow-[0_0_40px_rgba(57,255,20,0.6)] active:scale-95 transition-all z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Mic size={24} className="text-black" strokeWidth={2.5} />
          </Link>
        </div>
      </div>
    </nav>
  );
}
