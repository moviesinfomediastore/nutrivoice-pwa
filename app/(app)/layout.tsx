"use client";

import { useNutri } from "@/contexts/NutriProvider";
import { BottomNav } from "@/components/BottomNav";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { ready, user, profile } = useNutri();
  const router = useRouter();

  const needsOnboarding = ready && user && (!profile || !profile.onboarded);

  useEffect(() => {
    if (needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [needsOnboarding, router]);

  // Show loading spinner while auth state is resolving
  if (!ready) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#5A5A5A] text-sm">Loading…</p>
        </div>
      </div>
    );
  }

  // Block rendering while redirecting to onboarding — prevents child components
  // from rendering with null profile/goals and showing their own infinite spinners
  if (needsOnboarding) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#5A5A5A] text-sm">Setting up your profile…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] max-w-lg mx-auto relative">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-[#39FF14] focus:text-black focus:px-4 focus:py-2 focus:rounded-lg focus:font-bold focus:text-sm">
        Skip to main content
      </a>
      <main id="main-content" className="pb-24">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
