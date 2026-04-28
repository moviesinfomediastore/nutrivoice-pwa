"use client";

import { useNutri } from "@/contexts/NutriProvider";
import { dayKey, fmtTime } from "@/lib/nutrition";
import { RDV, type MicroKey } from "@/types/nutrition";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Scale, TrendingDown, TrendingUp, Target, Zap, Droplets, Trophy, ThumbsDown } from "lucide-react";

type Period = "7d" | "30d";
type Tab = "overview" | "weight" | "micros";

export default function HistoryPage() {
  const { meals, weights, profile, goals, water } = useNutri();
  const [period, setPeriod] = useState<Period>("7d");
  const [tab, setTab] = useState<Tab>("overview");
  const dsh = profile?.dayStartHour ?? 4;
  const calGoal = goals?.calories ?? 2100;

  const days = period === "7d" ? 7 : 30;

  // Build daily data for the selected period
  const dailyData = useMemo(() => {
    const map: Record<string, { calories: number; protein: number; carbs: number; fat: number; count: number }> = {};
    for (const m of meals) {
      const d = dayKey(new Date(m.loggedAt), dsh);
      if (!map[d]) map[d] = { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 };
      map[d].calories += m.totals.calories;
      map[d].protein += m.totals.protein;
      map[d].carbs += m.totals.carbs;
      map[d].fat += m.totals.fat;
      map[d].count++;
    }
    // Create array for last N days
    const result: { date: string; calories: number; protein: number; carbs: number; fat: number; count: number }[] = [];
    const today = dayKey(new Date(), dsh);
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = dayKey(d, dsh);
      result.push({ date: key, ...(map[key] ?? { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 }) });
    }
    return result;
  }, [meals, dsh, days]);

  // Stats
  const daysWithMeals = dailyData.filter((d) => d.count > 0);
  const avgCal = daysWithMeals.length > 0 ? Math.round(daysWithMeals.reduce((s, d) => s + d.calories, 0) / daysWithMeals.length) : 0;
  const streak = useMemo(() => {
    let s = 0;
    for (let i = dailyData.length - 1; i >= 0; i--) {
      if (dailyData[i]!.count > 0) s++;
      else break;
    }
    return s;
  }, [dailyData]);

  // Macro totals for pie chart
  const macroTotals = useMemo(() => {
    return dailyData.reduce((a, d) => ({ protein: a.protein + d.protein, carbs: a.carbs + d.carbs, fat: a.fat + d.fat }),
      { protein: 0, carbs: 0, fat: 0 });
  }, [dailyData]);
  const macroCals = macroTotals.protein * 4 + macroTotals.carbs * 4 + macroTotals.fat * 9;
  const pctP = macroCals > 0 ? (macroTotals.protein * 4 / macroCals) * 100 : 33;
  const pctC = macroCals > 0 ? (macroTotals.carbs * 4 / macroCals) * 100 : 33;
  const pctF = macroCals > 0 ? (macroTotals.fat * 9 / macroCals) * 100 : 34;

  // Bar chart max
  const maxCal = Math.max(...dailyData.map((d) => d.calories), calGoal * 1.2);

  // Top foods
  const topFoods = useMemo(() => {
    const map: Record<string, { count: number; kcal: number }> = {};
    for (const m of meals) {
      for (const ing of m.ingredients) {
        if (ing.isSupplement) continue;
        const key = ing.name.toLowerCase().trim();
        if (!map[key]) map[key] = { count: 0, kcal: 0 };
        map[key].count++;
        map[key].kcal += ing.calories;
      }
    }
    return Object.entries(map)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([name, data]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), ...data }));
  }, [meals]);

  // Weight data
  const latestWeight = weights.length > 0 ? weights[weights.length - 1]! : null;
  const firstWeight = weights.length > 0 ? weights[0]! : null;
  const weightDelta = latestWeight && firstWeight ? latestWeight.weightKg - firstWeight.weightKg : 0;
  const targetKg = profile?.targetWeightKg;
  const sparklineWeights = weights.slice(-14);

  // Micro data
  const pinnedMicros = profile?.pinnedMicros ?? ["iron", "calcium", "vitaminD", "b12", "omega3"];
  const microData = useMemo(() => {
    const result: Record<string, Record<MicroKey, number>> = {};
    for (const m of meals) {
      const d = dayKey(new Date(m.loggedAt), dsh);
      if (!result[d]) result[d] = { iron: 0, calcium: 0, vitaminD: 0, b12: 0, zinc: 0, magnesium: 0, potassium: 0, folate: 0, vitaminC: 0, omega3: 0 };
      for (const ing of m.ingredients) {
        for (const key of pinnedMicros) result[d]![key as MicroKey] += (ing as unknown as Record<string, number>)[key] ?? 0;
      }
    }
    return Object.entries(result).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 7);
  }, [meals, dsh, pinnedMicros]);

  return (
    <div className="px-5 pt-14 pb-28">
      <h1 className="text-[28px] font-bold tracking-tight mb-4">History</h1>

      {/* Period + Tab toggles */}
      <div className="flex items-center gap-2 mb-4">
        {(["7d", "30d"] as Period[]).map((p) => (
          <button key={p} onClick={() => setPeriod(p)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${period === p ? "bg-[#39FF14] text-black" : "bg-[#141414] text-[#5A5A5A] border border-[#1F1F1F]"}`}>
            {p === "7d" ? "7 Days" : "30 Days"}
          </button>
        ))}
        <div className="flex-1" />
        {(["overview", "weight", "micros"] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${tab === t ? "bg-[#1C1C1C] text-white" : "text-[#5A5A5A]"}`}>
            {t === "overview" ? "📊" : t === "weight" ? "⚖️" : "💊"}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2 mb-2">
            <div className="bg-[#141414] rounded-xl border border-[#1F1F1F] p-3 text-center">
              <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Avg/day</p>
              <p className="text-lg font-bold text-[#39FF14] mt-0.5">{avgCal}</p>
              <p className="text-[10px] text-[#5A5A5A]">kcal</p>
            </div>
            <div className="bg-[#141414] rounded-xl border border-[#1F1F1F] p-3 text-center">
              <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Goal</p>
              <p className="text-lg font-bold text-white mt-0.5">{calGoal}</p>
              <p className="text-[10px] text-[#5A5A5A]">kcal</p>
            </div>
            <div className="bg-[#141414] rounded-xl border border-[#1F1F1F] p-3 text-center">
              <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Streak</p>
              <p className="text-lg font-bold text-[#FFB020] mt-0.5">{streak}</p>
              <p className="text-[10px] text-[#5A5A5A]">days</p>
            </div>
          </div>

          {/* Best / Worst day + Macro averages */}
          {daysWithMeals.length > 1 && (
            <div className="grid grid-cols-2 gap-2 mb-4">
              {(() => {
                const best = daysWithMeals.reduce((a, b) => Math.abs(a.calories - calGoal) < Math.abs(b.calories - calGoal) ? a : b);
                const worst = daysWithMeals.reduce((a, b) => Math.abs(a.calories - calGoal) > Math.abs(b.calories - calGoal) ? a : b);
                return (
                  <>
                    <div className="bg-[#141414] rounded-xl border border-[#39FF14]/20 p-3">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Trophy size={12} className="text-[#39FF14]" />
                        <span className="text-[10px] text-[#39FF14] font-bold uppercase">Best Day</span>
                      </div>
                      <p className="text-sm font-bold">{new Date(best.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</p>
                      <p className="text-xs text-[#5A5A5A]">{Math.round(best.calories)} kcal</p>
                    </div>
                    <div className="bg-[#141414] rounded-xl border border-[#FF6B35]/20 p-3">
                      <div className="flex items-center gap-1.5 mb-1">
                        <ThumbsDown size={12} className="text-[#FF6B35]" />
                        <span className="text-[10px] text-[#FF6B35] font-bold uppercase">Worst Day</span>
                      </div>
                      <p className="text-sm font-bold">{new Date(worst.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</p>
                      <p className="text-xs text-[#5A5A5A]">{Math.round(worst.calories)} kcal</p>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* Macro averages */}
          {daysWithMeals.length > 0 && (
            <div className="bg-[#141414] rounded-xl border border-[#1F1F1F] p-3 mb-4 flex items-center justify-around">
              <div className="text-center">
                <p className="text-[9px] text-[#5A5A5A] font-bold uppercase">Avg Protein</p>
                <p className="text-sm font-bold text-[#39FF14]">{Math.round(macroTotals.protein / daysWithMeals.length)}g</p>
              </div>
              <div className="w-px h-6 bg-[#1F1F1F]" />
              <div className="text-center">
                <p className="text-[9px] text-[#5A5A5A] font-bold uppercase">Avg Carbs</p>
                <p className="text-sm font-bold text-[#00D4FF]">{Math.round(macroTotals.carbs / daysWithMeals.length)}g</p>
              </div>
              <div className="w-px h-6 bg-[#1F1F1F]" />
              <div className="text-center">
                <p className="text-[9px] text-[#5A5A5A] font-bold uppercase">Avg Fat</p>
                <p className="text-sm font-bold text-[#FF6B35]">{Math.round(macroTotals.fat / daysWithMeals.length)}g</p>
              </div>
            </div>
          )}

          {/* Bar Chart */}
          <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-4 mb-4">
            <h2 className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A] mb-3">Calorie trend</h2>
            <div className="relative h-[140px]">
              {/* Goal line */}
              <div className="absolute left-0 right-0 border-t border-dashed border-[#39FF14]/30"
                style={{ bottom: `${(calGoal / maxCal) * 100}%` }}>
                <span className="absolute -top-3 right-0 text-[9px] text-[#39FF14]/60">{calGoal}</span>
              </div>
              {/* Bars */}
              <div className="flex items-end gap-[2px] h-full">
                {dailyData.map((d) => {
                  const h = d.calories > 0 ? Math.max(4, (d.calories / maxCal) * 100) : 0;
                  const over = d.calories > calGoal;
                  const dayLabel = new Date(d.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "narrow" });
                  return (
                    <div key={d.date} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                      <div className="w-full relative flex-1 flex items-end">
                        <div className={`w-full rounded-t-sm transition-all duration-300 ${over ? "bg-[#FF6B35]" : d.calories > 0 ? "bg-[#39FF14]" : "bg-[#1C1C1C]"}`}
                          style={{ height: `${h}%` }} />
                      </div>
                      <span className="text-[8px] text-[#5A5A5A]">{period === "7d" ? dayLabel : ""}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Calendar Heatmap (30d only) */}
          {period === "30d" && (
            <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-4 mb-4">
              <h2 className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A] mb-3">Calendar</h2>
              <div className="grid grid-cols-7 gap-1">
                {dailyData.map((d) => {
                  const ratio = d.calories / Math.max(1, calGoal);
                  let bg = "#1C1C1C";
                  if (d.calories > 0) {
                    if (ratio > 1.1) bg = "#FF6B35";
                    else if (ratio >= 0.9) bg = "#39FF14";
                    else if (ratio >= 0.6) bg = "#39FF14aa";
                    else bg = "#39FF1455";
                  }
                  return (
                    <div key={d.date} className="aspect-square rounded-sm" style={{ backgroundColor: bg }}
                      title={`${d.date}: ${Math.round(d.calories)} kcal`} />
                  );
                })}
              </div>
              <div className="flex items-center gap-2 mt-2 justify-end">
                <span className="text-[9px] text-[#5A5A5A]">less</span>
                {["#1C1C1C", "#39FF1455", "#39FF14aa", "#39FF14", "#FF6B35"].map((c) => (
                  <div key={c} className="w-3 h-3 rounded-sm" style={{ backgroundColor: c }} />
                ))}
                <span className="text-[9px] text-[#5A5A5A]">over</span>
              </div>
            </div>
          )}

          {/* Macro Pie Chart */}
          <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-4 mb-4">
            <h2 className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A] mb-3">Macro split</h2>
            <div className="flex items-center gap-6">
              {/* SVG Donut */}
              <div className="relative w-[100px] h-[100px] flex-shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#1C1C1C" strokeWidth="12" />
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#39FF14" strokeWidth="12"
                    strokeDasharray={`${pctP * 2.39} ${238.76 - pctP * 2.39}`} strokeDashoffset="0" />
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#00D4FF" strokeWidth="12"
                    strokeDasharray={`${pctC * 2.39} ${238.76 - pctC * 2.39}`} strokeDashoffset={`${-pctP * 2.39}`} />
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#FF6B35" strokeWidth="12"
                    strokeDasharray={`${pctF * 2.39} ${238.76 - pctF * 2.39}`} strokeDashoffset={`${-(pctP + pctC) * 2.39}`} />
                </svg>
              </div>
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#39FF14]" />
                  <span className="text-sm flex-1">Protein</span>
                  <span className="text-sm font-bold">{Math.round(pctP)}%</span>
                  <span className="text-xs text-[#5A5A5A]">{Math.round(macroTotals.protein)}g</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#00D4FF]" />
                  <span className="text-sm flex-1">Carbs</span>
                  <span className="text-sm font-bold">{Math.round(pctC)}%</span>
                  <span className="text-xs text-[#5A5A5A]">{Math.round(macroTotals.carbs)}g</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#FF6B35]" />
                  <span className="text-sm flex-1">Fat</span>
                  <span className="text-sm font-bold">{Math.round(pctF)}%</span>
                  <span className="text-xs text-[#5A5A5A]">{Math.round(macroTotals.fat)}g</span>
                </div>
              </div>
            </div>
          </div>

          {/* Top Foods */}
          {topFoods.length > 0 && (
            <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-4 mb-4">
              <h2 className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A] mb-3">Top foods</h2>
              <div className="space-y-2">
                {topFoods.map((f, i) => (
                  <div key={f.name} className="flex items-center gap-3">
                    <span className="w-5 text-center text-xs font-bold text-[#5A5A5A]">{i + 1}</span>
                    <span className="flex-1 text-sm font-medium truncate">{f.name}</span>
                    <span className="text-xs text-[#5A5A5A]">{f.count}×</span>
                    <span className="text-xs font-semibold">{Math.round(f.kcal)} kcal</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Day breakdown */}
          <div className="space-y-2">
            {dailyData.filter((d) => d.count > 0).reverse().map((data) => (
              <div key={data.date} className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-bold text-sm">{new Date(data.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</p>
                  <p className="text-sm"><span className="font-bold text-[#39FF14]">{Math.round(data.calories)}</span><span className="text-[#5A5A5A]"> / {calGoal} kcal</span></p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center"><p className="text-[10px] text-[#5A5A5A] uppercase">Protein</p><p className="font-semibold text-sm">{Math.round(data.protein)}g</p></div>
                  <div className="text-center"><p className="text-[10px] text-[#5A5A5A] uppercase">Carbs</p><p className="font-semibold text-sm">{Math.round(data.carbs)}g</p></div>
                  <div className="text-center"><p className="text-[10px] text-[#5A5A5A] uppercase">Fat</p><p className="font-semibold text-sm">{Math.round(data.fat)}g</p></div>
                </div>
                <div className="mt-3 pt-3 border-t border-[#1F1F1F] space-y-1">
                  {meals.filter((m) => dayKey(new Date(m.loggedAt), dsh) === data.date).map((m) => (
                    <Link key={m.id} href={`/meal/${m.id}`} className="flex items-center justify-between py-1.5 hover:text-[#39FF14] transition-colors">
                      <div className="flex-1 min-w-0 mr-3">
                        <span className="text-sm truncate block">{m.name}</span>
                        {m.note && <p className="text-[11px] text-[#5A5A5A] italic truncate">📝 {m.note}</p>}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-xs text-[#5A5A5A]">{fmtTime(m.loggedAt)}</span>
                        <span className="text-xs font-semibold">{Math.round(m.totals.calories)}</span>
                        <ChevronRight size={14} className="text-[#5A5A5A]" />
                      </div>
                    </Link>
                  ))}
                </div>
                {/* Supplements for this day */}
                {(() => {
                  const dayMeals = meals.filter((m) => dayKey(new Date(m.loggedAt), dsh) === data.date);
                  const daySupps = dayMeals.flatMap(m => m.ingredients.filter(i => i.isSupplement));
                  const dayWater = water[data.date] ?? 0;
                  return (
                    <>
                      {daySupps.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-[#1F1F1F] flex items-center gap-2 flex-wrap">
                          <Zap size={12} className="text-[#39FF14] flex-shrink-0" />
                          {daySupps.map((s, si) => <span key={si} className="text-[11px] text-[#9A9A9A] bg-[#1C1C1C] px-2 py-0.5 rounded">{s.name}</span>)}
                        </div>
                      )}
                      {dayWater > 0 && (
                        <div className="mt-2 pt-2 border-t border-[#1F1F1F] flex items-center gap-2">
                          <Droplets size={12} className="text-[#00D4FF] flex-shrink-0" />
                          <span className="text-[11px] text-[#5A5A5A]">{dayWater} ml water</span>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "weight" && (
        <div className="space-y-4">
          {/* Weight header stats */}
          {latestWeight && (
            <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Current</p>
                  <p className="text-2xl font-bold">{profile?.weightUnit === "lbs" ? Math.round(latestWeight.weightKg * 2.20462 * 10) / 10 : latestWeight.weightKg} <span className="text-sm text-[#5A5A5A]">{profile?.weightUnit ?? "kg"}</span></p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Since start</p>
                  <p className={`text-lg font-bold ${weightDelta > 0 ? "text-[#FF6B35]" : weightDelta < 0 ? "text-[#39FF14]" : "text-white"}`}>
                    {weightDelta > 0 ? "+" : ""}{(profile?.weightUnit === "lbs" ? weightDelta * 2.20462 : weightDelta).toFixed(1)} {profile?.weightUnit ?? "kg"}
                  </p>
                </div>
              </div>

              {/* Target progress */}
              {targetKg && latestWeight && firstWeight && (
                <div className="pt-3 border-t border-[#1F1F1F]">
                  <div className="flex items-center gap-2 mb-2">
                    <Target size={14} className="text-[#00D4FF]" />
                    <span className="text-xs text-[#5A5A5A]">Target: {profile?.weightUnit === "lbs" ? Math.round(targetKg * 2.20462) : targetKg} {profile?.weightUnit ?? "kg"}</span>
                    <span className="text-xs font-bold text-[#00D4FF] ml-auto">
                      {Math.abs(Math.round((profile?.weightUnit === "lbs" ? (latestWeight.weightKg - targetKg) * 2.20462 : latestWeight.weightKg - targetKg) * 10) / 10)} {profile?.weightUnit ?? "kg"} to go
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#1C1C1C] overflow-hidden">
                    <div className="h-full bg-[#00D4FF] rounded-full transition-all" style={{
                      width: `${Math.min(100, Math.max(0, Math.abs(firstWeight.weightKg - latestWeight.weightKg) / Math.max(0.1, Math.abs(firstWeight.weightKg - targetKg)) * 100))}%`
                    }} />
                  </div>
                </div>
              )}

              {/* Sparkline */}
              {sparklineWeights.length >= 2 && (
                <div className="mt-4">
                  <svg viewBox={`0 0 ${sparklineWeights.length * 20} 50`} className="w-full h-[50px]">
                    {(() => {
                      const minW = Math.min(...sparklineWeights.map((w) => w.weightKg));
                      const maxW = Math.max(...sparklineWeights.map((w) => w.weightKg));
                      const range = maxW - minW || 1;
                      const points = sparklineWeights.map((w, i) => `${i * 20},${50 - ((w.weightKg - minW) / range) * 45}`).join(" ");
                      return <polyline points={points} fill="none" stroke="#00D4FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />;
                    })()}
                  </svg>
                </div>
              )}
            </div>
          )}

          {/* Weight entries */}
          {weights.length === 0 ? (
            <p className="text-[#5A5A5A] text-center py-12">No weight entries yet</p>
          ) : [...weights].reverse().map((w, i, arr) => {
            const prev = arr[i + 1];
            const diff = prev ? w.weightKg - prev.weightKg : 0;
            return (
              <div key={w.id} className="bg-[#141414] rounded-xl border border-[#1F1F1F] p-4 flex items-center gap-4">
                <Scale size={18} className="text-[#00D4FF]" />
                <div className="flex-1">
                  <p className="font-semibold">{profile?.weightUnit === "lbs" ? Math.round(w.weightKg * 2.20462 * 10) / 10 : w.weightKg} {profile?.weightUnit ?? "kg"}</p>
                  <p className="text-xs text-[#5A5A5A]">{new Date(w.date + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p>
                </div>
                {diff !== 0 && (
                  <div className={`flex items-center gap-1 text-xs font-semibold ${diff > 0 ? "text-[#FF6B35]" : "text-[#39FF14]"}`}>
                    {diff > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                    {diff > 0 ? "+" : ""}{(profile?.weightUnit === "lbs" ? diff * 2.20462 : diff).toFixed(1)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "micros" && (
        <div className="space-y-4">
          {microData.length === 0 ? (
            <p className="text-[#5A5A5A] text-center py-12">No data yet</p>
          ) : microData.map(([date, data]) => (
            <div key={date} className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-4">
              <p className="font-bold text-sm mb-3">{new Date(date + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</p>
              <div className="space-y-2">
                {pinnedMicros.map((key) => {
                  const rdv = RDV[key as MicroKey];
                  const val = data[key as MicroKey] ?? 0;
                  const pct = Math.min(1, val / rdv.value);
                  return (
                    <div key={key}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[#9A9A9A]">{rdv.label}</span>
                        <span className="font-semibold">{val.toFixed(1)} / {rdv.value} {rdv.unit}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#1C1C1C] overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct * 100}%`, backgroundColor: pct >= 1 ? "#39FF14" : pct >= 0.5 ? "#FFB020" : "#FF6B35" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
