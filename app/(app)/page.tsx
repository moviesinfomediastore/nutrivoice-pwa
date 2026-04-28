"use client";

import { useNutri } from "@/contexts/NutriProvider";
import { fmtTime, kgToLbs } from "@/lib/nutrition";
import { RDV, type MicroKey } from "@/types/nutrition";
import { CountUpNumber } from "@/components/CountUpNumber";
import { Droplets, Plus, Minus, ChevronRight, Zap, X, AlertTriangle, Utensils, Scale, Sparkles, Clock } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { OfflineBanner } from "@/components/OfflineBanner";

function getGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "Good morning";
  if (h >= 12 && h < 17) return "Good afternoon";
  if (h >= 17 && h < 21) return "Good evening";
  return "Late night";
}

function isDismissed(key: string): boolean {
  if (typeof window === "undefined") return true;
  const today = new Date().toISOString().slice(0, 10);
  return localStorage.getItem(`dismissed-${key}-${today}`) === "1";
}

function dismiss(key: string) {
  const today = new Date().toISOString().slice(0, 10);
  localStorage.setItem(`dismissed-${key}-${today}`, "1");
}

export default function TodayPage() {
  const { profile, goals, todaysMeals, todaysTotals, todaysWater, effectiveCalories, addWater, weights, addWeight, updateProfile } = useNutri();
  const [dismissed, setDismissed] = useState<Record<string, boolean>>({});
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [weightInput, setWeightInput] = useState("");
  const [showCustomWater, setShowCustomWater] = useState(false);
  const [customWaterMl, setCustomWaterMl] = useState("100");
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [aiSuggestionLoading, setAiSuggestionLoading] = useState(false);

  useEffect(() => {
    setDismissed({
      noMeals: isDismissed("noMeals"),
      lowProtein: isDismissed("lowProtein"),
      overTarget: isDismissed("overTarget"),
      nearEnd: isDismissed("nearEnd"),
      aiSuggestion: isDismissed("aiSuggestion"),
    });
  }, []);

  if (!profile || !goals) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const calGoal = effectiveCalories;
  const calPct = Math.min(1, todaysTotals.calories / Math.max(1, calGoal));
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - calPct * circumference;

  const waterGoal = profile.waterTargetMl ?? goals.water;
  const glassSize = profile.glassSizeMl;
  const glasses = profile.showGlasses ? Math.ceil(waterGoal / glassSize) : 0;
  const glassesFilled = Math.floor(todaysWater / glassSize);
  const pinnedMicros = profile.pinnedMicros ?? ["iron", "calcium", "vitaminD", "b12", "omega3"];

  // Smart banners logic
  const hour = new Date().getHours();
  const showNoMeals = !dismissed.noMeals && hour >= 11 && todaysMeals.length === 0;
  const showLowProtein = !dismissed.lowProtein && hour >= 19 && todaysTotals.protein < goals.protein * 0.7;
  const showOverTarget = !dismissed.overTarget && todaysTotals.calories > calGoal * 1.1;

  // Near-window-end banner
  const windowEndHour = ((profile.dayStartHour ?? 4) + 24) % 24;
  const hoursUntilEnd = ((windowEndHour - hour) + 24) % 24;
  const showNearEnd = !dismissed.nearEnd && hoursUntilEnd <= 2 && hoursUntilEnd > 0
    && todaysTotals.calories < calGoal * 0.85 && todaysMeals.length > 0;

  // AI food suggestion (fetch once when end-of-day conditions met)
  const shouldShowAiSuggestion = !dismissed.aiSuggestion && hour >= 19
    && todaysTotals.calories < calGoal * 0.85 && todaysMeals.length > 0
    && profile.aiSuggestions !== false;

  useEffect(() => {
    if (shouldShowAiSuggestion && !aiSuggestion && !aiSuggestionLoading) {
      setAiSuggestionLoading(true);
      fetch("/api/ai-suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          remaining: {
            calories: Math.round(calGoal - todaysTotals.calories),
            protein: Math.round(goals.protein - todaysTotals.protein),
            carbs: Math.round(goals.carbs - todaysTotals.carbs),
            fat: Math.round(goals.fat - todaysTotals.fat),
          }
        })
      }).then(r => r.json()).then(d => {
        if (d.suggestion) setAiSuggestion(d.suggestion);
      }).catch(() => {}).finally(() => setAiSuggestionLoading(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldShowAiSuggestion]);

  // Weigh-in prompt logic
  const lastWeightDate = weights.length > 0 ? weights[weights.length - 1]!.date : null;
  const daysSinceWeighIn = lastWeightDate
    ? Math.floor((Date.now() - new Date(lastWeightDate + "T12:00:00").getTime()) / 86400000)
    : 999;
  const showWeighIn = daysSinceWeighIn >= 7;

  // Today's supplements
  const todaysSupplements = useMemo(() => {
    const supps: { name: string; quantity: number; unit: string; protein: number }[] = [];
    for (const m of todaysMeals) {
      for (const ing of m.ingredients) {
        if (ing.isSupplement) supps.push({ name: ing.name, quantity: ing.quantity, unit: ing.unit, protein: ing.protein });
      }
    }
    return supps;
  }, [todaysMeals]);

  const dismissBanner = (key: string) => {
    dismiss(key);
    setDismissed((d) => ({ ...d, [key]: true }));
  };

  const logWeight = async () => {
    const v = parseFloat(weightInput);
    if (isNaN(v) || v <= 0) return;
    const kg = profile.weightUnit === "lbs" ? v / 2.20462 : v;
    await addWeight(Math.round(kg * 10) / 10);
    await updateProfile({ weightKg: Math.round(kg * 10) / 10 });
    setShowWeightModal(false);
    setWeightInput("");
  };

  const addCustomWater = () => {
    const n = parseInt(customWaterMl, 10);
    if (n > 0) addWater(n);
    setShowCustomWater(false);
    setCustomWaterMl("100");
  };

  return (
    <div className="px-5 pt-14">
      <OfflineBanner />
      {/* Header */}
      <div className="mb-6">
        <p className="text-[#5A5A5A] text-xs font-bold uppercase tracking-[3px] mb-1">
          {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
        </p>
        <h1 className="text-[28px] font-bold tracking-tight">
          {getGreeting()}{profile.name ? `, ${profile.name}` : ""} 👋
        </h1>
      </div>

      {/* Smart Banners */}
      {showNoMeals && (
        <Banner color="#00D4FF" icon={<Utensils size={16} />} text="You haven't logged any meals today — tap the mic to get started!" onDismiss={() => dismissBanner("noMeals")} />
      )}
      {showLowProtein && (
        <Banner color="#FFB020" icon={<AlertTriangle size={16} />} text={`Protein is only ${Math.round(todaysTotals.protein)}g / ${goals.protein}g — consider a high-protein snack.`} onDismiss={() => dismissBanner("lowProtein")} />
      )}
      {showOverTarget && (
        <Banner color="#FF6B35" icon={<AlertTriangle size={16} />} text={`You're ${Math.round(todaysTotals.calories - calGoal)} kcal over your target today.`} onDismiss={() => dismissBanner("overTarget")} />
      )}

      {/* Near-window-end banner */}
      {showNearEnd && (
        <Banner color="#00D4FF" icon={<Clock size={16} />} text={`Your tracking day ends soon — you're still ${Math.round(calGoal - todaysTotals.calories)} kcal below target.`} onDismiss={() => dismissBanner("nearEnd")} />
      )}

      {/* AI food suggestion banner */}
      {shouldShowAiSuggestion && aiSuggestion && (
        <div className="bg-[#141414] rounded-[18px] border-l-4 border-[#39FF14] p-4 mb-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-[#39FF14]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Sparkles size={16} className="text-[#39FF14]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[2px] text-[#39FF14] mb-1">AI Suggestion</p>
            <p className="text-sm text-[#E0E0E0] leading-relaxed">{aiSuggestion}</p>
          </div>
          <button onClick={() => dismissBanner("aiSuggestion")} className="text-[#5A5A5A] hover:text-white flex-shrink-0">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Weigh-in prompt */}
      {showWeighIn && (
        <div className="bg-[#141414] rounded-[18px] border border-[#00D4FF]/30 p-4 mb-4 flex items-center gap-3">
          <Scale size={18} className="text-[#00D4FF] flex-shrink-0" />
          <p className="flex-1 text-sm">Time to weigh in! It&apos;s been {daysSinceWeighIn > 100 ? "a while" : `${daysSinceWeighIn} days`}.</p>
          <button onClick={() => setShowWeightModal(true)} className="px-4 py-2 rounded-lg bg-[#00D4FF]/10 text-[#00D4FF] text-xs font-bold">Log</button>
        </div>
      )}

      {/* Calorie Ring */}
      <div className="bg-[#141414] rounded-[22px] border border-[#1F1F1F] p-6 mb-4">
        <div className="flex items-center gap-6">
          <div className="relative w-[110px] h-[110px] flex-shrink-0">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="45" fill="none" stroke="#1C1C1C" strokeWidth="8" />
              <circle
                cx="50" cy="50" r="45" fill="none"
              stroke={todaysTotals.calories / Math.max(1, calGoal) > 1 ? "#FF6B35" : calPct < 0.8 ? "#FFB800" : "#39FF14"} strokeWidth="8" strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <CountUpNumber value={Math.round(todaysTotals.calories)} className="text-2xl font-bold" />
              <span className="text-[10px] text-[#5A5A5A] font-semibold uppercase tracking-wider">kcal</span>
            </div>
          </div>

          <div className="flex-1 space-y-3">
            <MacroBar label="Protein" current={todaysTotals.protein} goal={goals.protein} color="#39FF14" unit="g" />
            <MacroBar label="Carbs" current={todaysTotals.carbs} goal={goals.carbs} color="#00D4FF" unit="g" />
            <MacroBar label="Fat" current={todaysTotals.fat} goal={goals.fat} color="#FF6B35" unit="g" />
            <MacroBar label="Fibre" current={todaysTotals.fibre} goal={30} color="#FFB020" unit="g" />
          </div>
        </div>

        <div className="flex items-center justify-between mt-4 pt-4 border-t border-[#1F1F1F]">
          <div className="text-center">
            <p className="text-[#39FF14] text-lg font-bold">{Math.max(0, Math.round(calGoal - todaysTotals.calories))}</p>
            <p className="text-[#5A5A5A] text-[10px] font-bold uppercase tracking-wider">Remaining</p>
          </div>
          <div className="text-center">
            <p className="text-white text-lg font-bold">{Math.round(todaysTotals.calories)}</p>
            <p className="text-[#5A5A5A] text-[10px] font-bold uppercase tracking-wider">Consumed</p>
          </div>
          <div className="text-center">
            <p className="text-[#5A5A5A] text-lg font-bold">{calGoal}</p>
            <p className="text-[#5A5A5A] text-[10px] font-bold uppercase tracking-wider">Goal</p>
          </div>
        </div>
      </div>

      {/* Water Tracker */}
      <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Droplets size={16} className="text-[#00D4FF]" />
            <span className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A]">Water</span>
            <button onClick={() => updateProfile({ showGlasses: !profile.showGlasses })}
              className="text-[9px] font-bold uppercase px-2 py-0.5 rounded border border-[#00D4FF]/40 text-[#00D4FF]">
              {profile.showGlasses ? "ml" : "glasses"}
            </button>
          </div>
          <span className="text-sm font-semibold text-[#00D4FF]">
            {todaysWater}ml / {waterGoal}ml
          </span>
        </div>

        {profile.showGlasses && glasses > 0 ? (
          <div className="flex items-center gap-2 flex-wrap mb-3">
            {Array.from({ length: glasses }).map((_, i) => (
              <button
                key={i}
                onClick={() => {
                  if (i < glassesFilled) addWater(-glassSize);
                  else addWater(glassSize);
                }}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                  i < glassesFilled ? "bg-[#00D4FF]/20 border border-[#00D4FF]/40" : "bg-[#1C1C1C] border border-[#2A2A2A]"
                }`}
              >
                <Droplets size={14} className={i < glassesFilled ? "text-[#00D4FF]" : "text-[#5A5A5A]"} />
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-3 mb-3">
            <button onClick={() => addWater(-250)} aria-label="Remove 250ml water" className="w-10 h-10 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] flex items-center justify-center active:scale-95 transition-transform">
              <Minus size={16} className="text-white" />
            </button>
            <div className="flex-1 h-2 rounded-full bg-[#1C1C1C] overflow-hidden">
              <div className="h-full bg-[#00D4FF] rounded-full transition-all duration-300" style={{ width: `${Math.min(100, (todaysWater / waterGoal) * 100)}%` }} />
            </div>
            <button onClick={() => addWater(250)} aria-label="Add 250ml water" className="w-10 h-10 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] flex items-center justify-center active:scale-95 transition-transform">
              <Plus size={16} className="text-white" />
            </button>
          </div>
        )}

        {/* Quick presets */}
        <div className="flex gap-2">
          {[250, 500, 750].map((ml) => (
            <button key={ml} onClick={() => addWater(ml)}
              className="flex-1 h-9 rounded-lg bg-[#00D4FF] text-[#001722] text-xs font-bold active:scale-95 transition-transform">
              +{ml}
            </button>
          ))}
          <button onClick={() => setShowCustomWater(true)}
            className="w-9 h-9 rounded-lg bg-[#1C1C1C] border border-[#2A2A2A] flex items-center justify-center">
            <Plus size={14} className="text-[#5A5A5A]" />
          </button>
        </div>
      </div>

      {/* Pinned Micros */}
      {pinnedMicros.length > 0 && (
        <div className="grid grid-cols-5 gap-2 mb-4">
          {pinnedMicros.map((key) => {
            const rdv = RDV[key as MicroKey];
            const value = todaysTotals.micros[key as MicroKey] ?? 0;
            const pct = Math.min(1, value / rdv.value);
            return (
              <div key={key} className="bg-[#141414] rounded-xl border border-[#1F1F1F] p-3 text-center">
                <p className="text-[10px] text-[#5A5A5A] font-bold uppercase tracking-wider truncate">{rdv.label}</p>
                <p className="text-sm font-bold text-white mt-1">{Math.round(pct * 100)}%</p>
                <div className="h-1 rounded-full bg-[#1C1C1C] mt-2 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct * 100}%`,
                      backgroundColor: pct >= 1 ? "#39FF14" : pct >= 0.5 ? "#FFB020" : "#FF6B35",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Today's Meals */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A]">Today&apos;s meals</h2>
          <span className="text-xs text-[#5A5A5A] font-medium">{todaysMeals.length} logged</span>
        </div>

        {todaysMeals.length === 0 ? (
          <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-8 text-center">
            <Zap size={24} className="text-[#5A5A5A] mx-auto mb-3" />
            <p className="text-[15px] font-semibold mb-1">No meals logged yet</p>
            <p className="text-[#5A5A5A] text-sm">Tap the mic button to log your first meal</p>
          </div>
        ) : (
          <div className="space-y-2">
            {todaysMeals.map((meal) => (
              <Link
                key={meal.id}
                href={`/meal/${meal.id}`}
                className="flex items-center gap-3 bg-[#141414] rounded-2xl border border-[#1F1F1F] p-4 hover:bg-[#1C1C1C] transition-colors active:scale-[0.98]"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[15px] truncate">{meal.name}</p>
                  <p className="text-[#5A5A5A] text-xs mt-1">
                    {fmtTime(meal.loggedAt)} · {meal.ingredients.length} items
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-bold text-[15px]">{Math.round(meal.totals.calories)}</p>
                  <p className="text-[#5A5A5A] text-[10px] font-semibold uppercase">kcal</p>
                </div>
                <ChevronRight size={16} className="text-[#5A5A5A] flex-shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Supplements section */}
      {todaysSupplements.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Zap size={14} className="text-[#39FF14]" />
            <h2 className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A]">Supplements</h2>
          </div>
          <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] divide-y divide-[#1F1F1F]">
            {todaysSupplements.map((s, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3">
                <div className="w-7 h-7 rounded-full bg-[#39FF14]/10 flex items-center justify-center flex-shrink-0">
                  <Zap size={12} className="text-[#39FF14]" />
                </div>
                <span className="flex-1 font-medium text-sm truncate">{s.name}</span>
                <span className="text-xs text-[#5A5A5A]">{s.quantity} {s.unit}</span>
                {s.protein > 0 && <span className="text-xs text-[#39FF14] font-semibold">{Math.round(s.protein)}g P</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Spacer for bottom nav */}
      <div className="h-24" />

      {/* Weight Modal */}
      {showWeightModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center px-5" onClick={() => setShowWeightModal(false)}>
          <div className="bg-[#141414] rounded-[22px] border border-[#2A2A2A] p-6 w-full max-w-[360px]" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4">Log Weight</h3>
            <div className="flex items-center gap-3 mb-5">
              <input type="number" value={weightInput} onChange={(e) => setWeightInput(e.target.value)} placeholder={profile.weightUnit === "lbs" ? "lbs" : "kg"} autoFocus
                className="flex-1 h-12 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-white px-4 text-lg font-bold focus:outline-none focus:border-[#39FF14]/50" />
              <span className="text-[#5A5A5A] font-semibold">{profile.weightUnit}</span>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowWeightModal(false)} className="flex-1 h-11 rounded-xl border border-[#2A2A2A] font-semibold text-sm">Cancel</button>
              <button onClick={logWeight} className="flex-1 h-11 rounded-xl bg-[#39FF14] text-black font-bold text-sm">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Water Modal */}
      {showCustomWater && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center px-5" onClick={() => setShowCustomWater(false)}>
          <div className="bg-[#141414] rounded-[22px] border border-[#2A2A2A] p-6 w-full max-w-[360px]" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4">Custom amount</h3>
            <div className="flex items-center gap-3 mb-5">
              <input type="number" value={customWaterMl} onChange={(e) => setCustomWaterMl(e.target.value)} autoFocus
                className="flex-1 h-12 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-white px-4 text-lg font-bold focus:outline-none focus:border-[#39FF14]/50" />
              <span className="text-[#5A5A5A] font-semibold">ml</span>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowCustomWater(false)} className="flex-1 h-11 rounded-xl border border-[#2A2A2A] font-semibold text-sm">Cancel</button>
              <button onClick={addCustomWater} className="flex-1 h-11 rounded-xl bg-[#00D4FF] text-[#001722] font-bold text-sm">Add</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* --- Subcomponents --- */

function Banner({ color, icon, text, onDismiss }: { color: string; icon: React.ReactNode; text: string; onDismiss: () => void }) {
  return (
    <div className="rounded-[14px] p-3.5 mb-3 flex items-center gap-3" style={{ backgroundColor: color + "12", borderColor: color + "40", borderWidth: 1 }}>
      <div style={{ color }}>{icon}</div>
      <p className="flex-1 text-sm" style={{ color }}>{text}</p>
      <button onClick={onDismiss} className="w-7 h-7 rounded-full flex items-center justify-center" style={{ backgroundColor: color + "20" }}>
        <X size={14} style={{ color }} />
      </button>
    </div>
  );
}

function MacroBar({ label, current, goal, color, unit }: {
  label: string; current: number; goal: number; color: string; unit: string;
}) {
  const pct = Math.min(1, current / Math.max(1, goal));
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5A5A5A]">{label}</span>
        <span className="text-xs font-semibold" style={{ color }}>
          {Math.round(current)}/{goal}{unit}
        </span>
      </div>
      <div className="h-[6px] rounded-full bg-[#1C1C1C] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct * 100}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
