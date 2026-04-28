"use client";

import { useNutri } from "@/contexts/NutriProvider";
import { computeGoals, cmToFtIn, ftInToCm, kgToLbs, lbsToKg } from "@/lib/nutrition";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Activity, Goal, Sex } from "@/types/nutrition";
import { Mic, CheckCircle } from "lucide-react";

const steps = ["Welcome", "Name", "Body", "Activity", "Goal", "Calories", "Macros", "Summary"];

const DEFICIT_PRESETS = [
  { label: "Mild", value: 200, desc: "Slow & sustainable" },
  { label: "Moderate", value: 400, desc: "Balanced approach" },
  { label: "Aggressive", value: 600, desc: "Faster results" },
];
const SURPLUS_PRESETS = [
  { label: "Lean Bulk", value: 200, desc: "Minimal fat gain" },
  { label: "Standard", value: 400, desc: "Good for muscle" },
  { label: "Fast Gain", value: 600, desc: "Maximum growth" },
];
const PROTEIN_PRESETS = [1.2, 1.6, 1.8, 2.0, 2.2];

export default function OnboardingPage() {
  const { finishOnboarding } = useNutri();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [sex, setSex] = useState<Sex>("male");
  const [age, setAge] = useState(25);
  const [heightCm, setHeightCm] = useState(170);
  const [weightKg, setWeightKg] = useState(70);
  const [activity, setActivity] = useState<Activity>("moderate");
  const [goal, setGoal] = useState<Goal>("maintain");
  const [deltaKcal, setDeltaKcal] = useState(400);
  const [proteinPerKg, setProteinPerKg] = useState(1.6);
  const [fatPercent, setFatPercent] = useState(25);
  const [targetWeightKg, setTargetWeightKg] = useState<number | null>(null);
  const [weightUnit, setWeightUnit] = useState<"kg" | "lbs">("kg");
  const [lengthUnit, setLengthUnit] = useState<"cm" | "ftIn">("cm");
  const [ftVal, setFtVal] = useState(5);
  const [inVal, setInVal] = useState(7);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pre-compute goals for summary step
  const previewGoals = computeGoals({ sex, age, heightCm, weightKg, activity, goal, deltaKcal, proteinPerKg, fatPercent });
  const maintenanceKcal = computeGoals({ sex, age, heightCm, weightKg, activity, goal: "maintain", deltaKcal: 0, proteinPerKg, fatPercent }).calories;

  const canNext = () => {
    if (step === 1) return name.trim().length > 0;
    return true;
  };

  const next = () => {
    // Sync height from ft/in inputs
    if (step === 2 && lengthUnit === "ftIn") {
      setHeightCm(ftInToCm(ftVal, inVal));
    }
    if (step < steps.length - 1) setStep(step + 1);
  };

  const finish = async (goToLog?: boolean) => {
    setLoading(true); setError(null);
    try {
      // Sync height from ft/in
      const finalHeightCm = lengthUnit === "ftIn" ? ftInToCm(ftVal, inVal) : heightCm;
      await finishOnboarding({
        name, sex, age, heightCm: finalHeightCm, weightKg, activity, goal, deltaKcal, proteinPerKg, fatPercent,
        lengthUnit, weightUnit, targetWeightKg: targetWeightKg ?? undefined,
      });
      router.push(goToLog ? "/log" : "/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
      setLoading(false);
    }
  };

  const activities: { value: Activity; label: string; desc: string }[] = [
    { value: "sedentary", label: "Sedentary", desc: "Little or no exercise" },
    { value: "light", label: "Light", desc: "1-3 days/week" },
    { value: "moderate", label: "Moderate", desc: "3-5 days/week" },
    { value: "active", label: "Active", desc: "6-7 days/week" },
    { value: "athlete", label: "Athlete", desc: "Intense daily training" },
  ];

  const goalOptions: { value: Goal; label: string; desc: string }[] = [
    { value: "lose", label: "Lose weight", desc: "Calorie deficit" },
    { value: "maintain", label: "Maintain", desc: "Stay where you are" },
    { value: "gain", label: "Gain weight", desc: "Calorie surplus" },
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col px-5 pt-14 pb-8">
      {/* Progress bar */}
      {step > 0 && (
        <div className="flex gap-1.5 mb-8">
          {steps.slice(1).map((_, i) => (
            <div key={i} className={`flex-1 h-1 rounded-full transition-colors ${i < step ? "bg-[#39FF14]" : "bg-[#1C1C1C]"}`} />
          ))}
        </div>
      )}

      <div className="flex-1">
        {/* Step 0: Welcome */}
        {step === 0 && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
            <div className="w-24 h-24 rounded-full bg-[#39FF14]/10 border-2 border-[#39FF14]/30 flex items-center justify-center mb-6">
              <Mic size={42} className="text-[#39FF14]" />
            </div>
            <h1 className="text-[32px] font-bold mb-2">NutriVoice</h1>
            <p className="text-[#39FF14] text-lg font-semibold mb-4">Speak. Track. Done.</p>
            <p className="text-[#5A5A5A] text-sm max-w-[300px] leading-relaxed mb-8">
              Track your nutrition effortlessly with just your voice. No typing, no scanning — just speak what you ate.
            </p>
            <p className="text-[#5A5A5A] text-[10px] max-w-[280px]">
              NutriVoice uses AI to estimate nutritional values. These are approximations and should not replace professional dietary advice.
            </p>
          </div>
        )}

        {/* Step 1: Name */}
        {step === 1 && (
          <div>
            <h1 className="text-[28px] font-bold mb-2">What&apos;s your name?</h1>
            <p className="text-[#5A5A5A] text-sm mb-8">So we know what to call you</p>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name"
              className="w-full h-14 rounded-2xl bg-[#141414] border border-[#1F1F1F] text-white px-5 text-lg font-semibold placeholder:text-[#5A5A5A] focus:outline-none focus:border-[#39FF14]/50" />
          </div>
        )}

        {/* Step 2: Body */}
        {step === 2 && (
          <div>
            <h1 className="text-[28px] font-bold mb-2">About you</h1>
            <p className="text-[#5A5A5A] text-sm mb-8">For accurate calorie calculations</p>
            <div className="space-y-5">
              <div>
                <label className="text-[#9A9A9A] text-xs font-bold uppercase tracking-wider block mb-2">Sex</label>
                <div className="flex gap-3">
                  {(["male", "female"] as Sex[]).map((s) => (
                    <button key={s} onClick={() => setSex(s)}
                      className={`flex-1 h-12 rounded-xl font-bold text-sm capitalize transition-colors ${sex === s ? "bg-[#39FF14] text-black" : "bg-[#141414] border border-[#1F1F1F] text-[#5A5A5A]"}`}>{s}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[#9A9A9A] text-xs font-bold uppercase tracking-wider block mb-2">Age</label>
                <input type="number" value={age} onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full h-12 rounded-xl bg-[#141414] border border-[#1F1F1F] text-white px-4 font-semibold focus:outline-none focus:border-[#39FF14]/50" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[#9A9A9A] text-xs font-bold uppercase tracking-wider">Height</label>
                  <div className="flex rounded-lg overflow-hidden border border-[#2A2A2A]">
                    {(["cm", "ftIn"] as const).map((u) => (
                      <button key={u} onClick={() => {
                        setLengthUnit(u);
                        if (u === "ftIn") { const { ft, inch } = cmToFtIn(heightCm); setFtVal(ft); setInVal(inch); }
                        else { setHeightCm(ftInToCm(ftVal, inVal)); }
                      }}
                        className={`px-3 py-1 text-xs font-bold ${lengthUnit === u ? "bg-[#39FF14] text-black" : "bg-[#1C1C1C] text-[#5A5A5A]"}`}>
                        {u === "ftIn" ? "ft/in" : u}
                      </button>
                    ))}
                  </div>
                </div>
                {lengthUnit === "cm" ? (
                  <input type="number" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))}
                    className="w-full h-12 rounded-xl bg-[#141414] border border-[#1F1F1F] text-white px-4 font-semibold focus:outline-none focus:border-[#39FF14]/50" />
                ) : (
                  <div className="flex gap-3">
                    <div className="flex-1 relative">
                      <input type="number" value={ftVal} onChange={(e) => setFtVal(Number(e.target.value))}
                        className="w-full h-12 rounded-xl bg-[#141414] border border-[#1F1F1F] text-white px-4 pr-10 font-semibold focus:outline-none focus:border-[#39FF14]/50" />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A5A5A] text-sm font-semibold">ft</span>
                    </div>
                    <div className="flex-1 relative">
                      <input type="number" value={inVal} onChange={(e) => setInVal(Number(e.target.value))}
                        className="w-full h-12 rounded-xl bg-[#141414] border border-[#1F1F1F] text-white px-4 pr-10 font-semibold focus:outline-none focus:border-[#39FF14]/50" />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A5A5A] text-sm font-semibold">in</span>
                    </div>
                  </div>
                )}
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[#9A9A9A] text-xs font-bold uppercase tracking-wider">Weight</label>
                  <div className="flex rounded-lg overflow-hidden border border-[#2A2A2A]">
                    {(["kg", "lbs"] as const).map((u) => (
                      <button key={u} onClick={() => {
                        setWeightUnit(u);
                        if (u === "lbs") setWeightKg(weightKg);
                        else setWeightKg(weightKg);
                      }}
                        className={`px-3 py-1 text-xs font-bold ${weightUnit === u ? "bg-[#39FF14] text-black" : "bg-[#1C1C1C] text-[#5A5A5A]"}`}>{u}</button>
                    ))}
                  </div>
                </div>
                <div className="relative">
                  <input type="number" value={weightUnit === "lbs" ? Math.round(kgToLbs(weightKg)) : weightKg}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setWeightKg(weightUnit === "lbs" ? lbsToKg(v) : v);
                    }}
                    className="w-full h-12 rounded-xl bg-[#141414] border border-[#1F1F1F] text-white px-4 pr-14 font-semibold focus:outline-none focus:border-[#39FF14]/50" />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A5A5A] text-sm font-semibold">{weightUnit}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Activity */}
        {step === 3 && (
          <div>
            <h1 className="text-[28px] font-bold mb-2">Activity level</h1>
            <p className="text-[#5A5A5A] text-sm mb-8">How active are you?</p>
            <div className="space-y-3">
              {activities.map((a) => (
                <button key={a.value} onClick={() => setActivity(a.value)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-colors ${activity === a.value ? "border-[#39FF14]/50 bg-[#39FF14]/5" : "border-[#1F1F1F] bg-[#141414]"}`}>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${activity === a.value ? "border-[#39FF14]" : "border-[#5A5A5A]"}`}>
                    {activity === a.value && <div className="w-2.5 h-2.5 rounded-full bg-[#39FF14]" />}
                  </div>
                  <div className="text-left"><p className="font-semibold">{a.label}</p><p className="text-xs text-[#5A5A5A]">{a.desc}</p></div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 4: Goal */}
        {step === 4 && (
          <div>
            <h1 className="text-[28px] font-bold mb-2">Your goal</h1>
            <p className="text-[#5A5A5A] text-sm mb-8">What are you aiming for?</p>
            <div className="space-y-3">
              {goalOptions.map((g) => (
                <button key={g.value} onClick={() => setGoal(g.value)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-colors ${goal === g.value ? "border-[#39FF14]/50 bg-[#39FF14]/5" : "border-[#1F1F1F] bg-[#141414]"}`}>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${goal === g.value ? "border-[#39FF14]" : "border-[#5A5A5A]"}`}>
                    {goal === g.value && <div className="w-2.5 h-2.5 rounded-full bg-[#39FF14]" />}
                  </div>
                  <div className="text-left"><p className="font-semibold">{g.label}</p><p className="text-xs text-[#5A5A5A]">{g.desc}</p></div>
                </button>
              ))}

              {/* Target weight */}
              {goal !== "maintain" && (
                <div className="mt-4">
                  <label className="text-[#9A9A9A] text-xs font-bold uppercase tracking-wider block mb-2">Target weight (optional)</label>
                  <div className="relative">
                    <input type="number" value={targetWeightKg ? (weightUnit === "lbs" ? Math.round(kgToLbs(targetWeightKg)) : targetWeightKg) : ""}
                      onChange={(e) => {
                        const v = e.target.value ? Number(e.target.value) : null;
                        setTargetWeightKg(v ? (weightUnit === "lbs" ? lbsToKg(v) : v) : null);
                      }}
                      placeholder="e.g. 65"
                      className="w-full h-12 rounded-xl bg-[#141414] border border-[#1F1F1F] text-white px-4 pr-12 font-semibold placeholder:text-[#5A5A5A] focus:outline-none focus:border-[#39FF14]/50" />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A5A5A] text-sm font-semibold">{weightUnit}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 5: Calories — TDEE Transparency */}
        {step === 5 && (
          <div>
            <h1 className="text-[28px] font-bold mb-2">Your calorie target</h1>
            <p className="text-[#5A5A5A] text-sm mb-8">Based on your body stats and activity level</p>

            <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-5 mb-6">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">⚖️</span>
                <div>
                  <p className="text-[10px] text-[#5A5A5A] font-bold uppercase tracking-wider">Maintenance (TDEE)</p>
                  <p className="text-xl font-bold text-white">{maintenanceKcal} <span className="text-sm text-[#5A5A5A]">kcal/day</span></p>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-4 pt-4 border-t border-[#1F1F1F]">
                <span className="text-lg">🎯</span>
                <div>
                  <p className="text-[10px] text-[#5A5A5A] font-bold uppercase tracking-wider">Your Daily Target</p>
                  <p className="text-xl font-bold text-[#39FF14]">{previewGoals.calories} <span className="text-sm text-[#5A5A5A]">kcal/day</span></p>
                </div>
              </div>

              {goal !== "maintain" && (
                <div className="pt-4 border-t border-[#1F1F1F]">
                  <p className="text-sm text-[#9A9A9A]">
                    That&apos;s a <span className="text-white font-bold">{deltaKcal} kcal {goal === "lose" ? "deficit" : "surplus"}</span> per day
                  </p>
                  <p className="text-sm text-[#9A9A9A] mt-1">
                    ≈ <span className="text-[#39FF14] font-bold">{(deltaKcal / 7700 * 7).toFixed(2)} kg</span> {goal === "lose" ? "loss" : "gain"} per week
                  </p>
                </div>
              )}

              {goal === "maintain" && (
                <div className="pt-4 border-t border-[#1F1F1F]">
                  <p className="text-sm text-[#9A9A9A]">Your daily target matches your maintenance — no deficit or surplus.</p>
                </div>
              )}
            </div>

            {/* Deficit/Surplus presets */}
            {goal !== "maintain" && (
              <div>
                <label className="text-[#9A9A9A] text-xs font-bold uppercase tracking-wider block mb-3">
                  {goal === "lose" ? "Deficit" : "Surplus"} intensity
                </label>
                <div className="flex gap-2">
                  {(goal === "lose" ? DEFICIT_PRESETS : SURPLUS_PRESETS).map((p) => (
                    <button key={p.value} onClick={() => setDeltaKcal(p.value)}
                      className={`flex-1 p-3 rounded-xl border text-center transition-colors ${deltaKcal === p.value ? "border-[#39FF14]/50 bg-[#39FF14]/5" : "border-[#1F1F1F] bg-[#141414]"}`}>
                      <p className="font-bold text-sm">{goal === "lose" ? "−" : "+"}{p.value}</p>
                      <p className="text-[10px] text-[#5A5A5A] mt-0.5">{p.label}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 6: Macros */}
        {step === 6 && (
          <div>
            <h1 className="text-[28px] font-bold mb-2">Fine-tune macros</h1>
            <p className="text-[#5A5A5A] text-sm mb-8">Advanced — defaults work great</p>
            <div className="space-y-5">
              <div>
                <label className="text-[#9A9A9A] text-xs font-bold uppercase tracking-wider block mb-3">Protein per kg body weight</label>
                <div className="flex gap-2">
                  {PROTEIN_PRESETS.map((p) => (
                    <button key={p} onClick={() => setProteinPerKg(p)}
                      className={`flex-1 h-11 rounded-xl font-bold text-sm transition-colors ${proteinPerKg === p ? "bg-[#39FF14] text-black" : "bg-[#141414] border border-[#1F1F1F] text-[#5A5A5A]"}`}>
                      {p}
                    </button>
                  ))}
                </div>
                <p className="text-[#5A5A5A] text-xs mt-2">= {Math.round(proteinPerKg * weightKg)}g protein/day</p>
              </div>
              <div>
                <label className="text-[#9A9A9A] text-xs font-bold uppercase tracking-wider block mb-2">Fat percentage of calories</label>
                <input type="number" value={fatPercent} onChange={(e) => setFatPercent(Number(e.target.value))}
                  className="w-full h-12 rounded-xl bg-[#141414] border border-[#1F1F1F] text-white px-4 font-semibold focus:outline-none focus:border-[#39FF14]/50" />
              </div>
            </div>
          </div>
        )}

        {/* Step 7: Summary */}
        {step === 7 && (
          <div className="flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-full bg-[#39FF14]/10 border-2 border-[#39FF14]/30 flex items-center justify-center mb-4">
              <CheckCircle size={36} className="text-[#39FF14]" />
            </div>
            <h1 className="text-[28px] font-bold mb-1">You&apos;re set, {name}!</h1>
            <p className="text-[#5A5A5A] text-sm mb-6">Here&apos;s your personalised plan:</p>

            <div className="w-full bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-5 mb-4 text-left">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Maintenance</p>
                  <p className="text-lg font-bold text-white">{maintenanceKcal} <span className="text-sm text-[#5A5A5A]">kcal</span></p>
                </div>
                <div>
                  <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Your Target</p>
                  <p className="text-lg font-bold text-[#39FF14]">{previewGoals.calories} <span className="text-sm text-[#5A5A5A]">kcal</span></p>
                </div>
              </div>
              {goal !== "maintain" && (
                <p className="text-xs text-[#5A5A5A] mb-4">
                  {goal === "lose" ? `−${deltaKcal} kcal deficit/day` : `+${deltaKcal} kcal surplus/day`}
                </p>
              )}
              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#1F1F1F]">
                <div className="text-center">
                  <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Protein</p>
                  <p className="font-bold text-[#39FF14]">{previewGoals.protein}g</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Carbs</p>
                  <p className="font-bold text-[#00D4FF]">{previewGoals.carbs}g</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Fat</p>
                  <p className="font-bold text-[#FF6B35]">{previewGoals.fat}g</p>
                </div>
              </div>
            </div>

            <div className="w-full flex gap-3">
              <button onClick={() => finish(true)} disabled={loading}
                className="flex-1 h-[52px] rounded-2xl border border-[#39FF14]/30 text-[#39FF14] font-bold text-sm disabled:opacity-50">
                🎤 Log my first meal
              </button>
              <button onClick={() => finish(false)} disabled={loading}
                className="flex-1 h-[52px] rounded-2xl bg-[#39FF14] text-black font-bold text-sm disabled:opacity-50">
                {loading ? "Setting up…" : "Open app"}
              </button>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-[#FF4444]/10 border border-[#FF4444]/30 rounded-xl px-4 py-3 mt-4">
          <p className="text-[#FF4444] text-sm">{error}</p>
        </div>
      )}

      {step > 0 && step < 7 && (
        <div className="flex gap-3 mt-4">
          <button onClick={() => setStep(step - 1)} className="h-[56px] px-8 rounded-2xl border border-[#2A2A2A] font-bold text-sm">Back</button>
          <button onClick={next} disabled={!canNext()}
            className="flex-1 h-[56px] rounded-2xl bg-[#39FF14] text-black font-bold text-sm disabled:opacity-50 transition-opacity">
            Continue
          </button>
        </div>
      )}

      {step === 0 && (
        <button onClick={next} className="w-full h-[56px] rounded-2xl bg-[#39FF14] text-black font-bold text-sm mt-4">
          GET STARTED
        </button>
      )}
    </div>
  );
}
