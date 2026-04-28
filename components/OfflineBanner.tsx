"use client";

import { useOnline } from "@/lib/useOnline";
import { WifiOff } from "lucide-react";

/**
 * Small banner indicating the user is offline.
 * Only renders when navigator.onLine is false.
 */
export function OfflineBanner() {
  const isOnline = useOnline();

  if (isOnline) return null;

  return (
    <div className="bg-[#FFB020]/10 border border-[#FFB020]/30 rounded-xl px-4 py-3 mb-4 flex items-center gap-3">
      <WifiOff size={16} className="text-[#FFB020] flex-shrink-0" />
      <p className="text-[#FFB020] text-sm">You&apos;re offline. Some features may be limited.</p>
    </div>
  );
}
