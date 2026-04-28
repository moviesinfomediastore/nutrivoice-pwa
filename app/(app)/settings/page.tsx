"use client";

import { useNutri } from "@/contexts/NutriProvider";
import { cmToFtIn, kgToLbs, ftInToCm, lbsToKg } from "@/lib/nutrition";
import { mealsToCsv, weightsToCsv } from "@/lib/csv";
import { RDV, type MicroKey, type CustomCaloriePlan, type Activity, type Goal, type Sex } from "@/types/nutrition";
import { User, Scale, Target, Download, LogOut, ChevronRight, Globe, Clock, Bell, Zap, Trash2, X, Check, AlertTriangle, Bookmark } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const LANGUAGES = [
  { code: "auto", label: "Auto-detect" },
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "hi", label: "हिन्दी" },
  { code: "zh", label: "中文" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
  { code: "pt", label: "Português" },
  { code: "ar", label: "العربية" },
];

const DAY_HOURS = [0, 3, 4, 5, 6];

export default function SettingsPage() {
  const { user, profile, goals, updateProfile, signOut, meals, weights, addWeight, refreshData, templates, deleteMeal } = useNutri();
  const router = useRouter();
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [weightInput, setWeightInput] = useState("");
  const [showCaloriePlan, setShowCaloriePlan] = useState(false);
  const [planStart, setPlanStart] = useState("");
  const [planEnd, setPlanEnd] = useState("");
  const [planDays, setPlanDays] = useState("30");
  const [showMicroModal, setShowMicroModal] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [editName, setEditName] = useState("");
  const [editSex, setEditSex] = useState<Sex>("male");
  const [editAge, setEditAge] = useState("");
  const [editHeightCm, setEditHeightCm] = useState("");
  const [editWeightKg, setEditWeightKg] = useState("");
  const [editActivity, setEditActivity] = useState<Activity>("moderate");
  const [editGoal, setEditGoal] = useState<Goal>("maintain");
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [weightNote, setWeightNote] = useState("");

  if (!profile || !goals) return null;

  const supabase = createClient();

  const downloadFile = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };

  const logWeight = async () => {
    const v = parseFloat(weightInput);
    if (isNaN(v) || v < 20 || v > 300) return;
    const kg = profile.weightUnit === "lbs" ? lbsToKg(v) : v;
    await addWeight(kg, weightNote.trim() || undefined);
    await updateProfile({ weightKg: kg });
    setShowWeightModal(false); setWeightInput(""); setWeightNote("");
  };

  const saveCaloriePlan = async () => {
    const start = parseInt(planStart); const end = parseInt(planEnd); const d = parseInt(planDays);
    if (isNaN(start) || isNaN(end) || isNaN(d) || d <= 0) return;
    const now = Date.now();
    const plan: CustomCaloriePlan = { startCal: start, endCal: end, startTs: now, endTs: now + d * 86400000 };
    await updateProfile({ customCaloriePlan: plan });
    setShowCaloriePlan(false);
  };

  const cancelCaloriePlan = async () => {
    await updateProfile({ customCaloriePlan: null });
  };

  const toggleMicro = async (key: MicroKey) => {
    const current = profile.pinnedMicros ?? [];
    const next = current.includes(key) ? current.filter((k) => k !== key) : current.length < 5 ? [...current, key] : current;
    await updateProfile({ pinnedMicros: next as MicroKey[] });
  };

  const startProfileEdit = () => {
    setEditName(profile.name); setEditSex(profile.sex); setEditAge(String(profile.age));
    setEditHeightCm(String(profile.heightCm)); setEditWeightKg(String(profile.weightKg));
    setEditActivity(profile.activity); setEditGoal(profile.goal);
    setShowProfileEdit(true);
  };

  const saveProfileEdit = async () => {
    await updateProfile({
      name: editName, sex: editSex, age: parseInt(editAge) || profile.age,
      heightCm: parseFloat(editHeightCm) || profile.heightCm, weightKg: parseFloat(editWeightKg) || profile.weightKg,
      activity: editActivity, goal: editGoal,
    });
    setShowProfileEdit(false);
  };

  const resetAllData = async () => {
    if (!confirm("Reset all your data? This will delete all meals, weights, and water logs. This cannot be undone.")) return;
    try {
      const userId = profile.id;
      if (meals.length > 0) {
        await supabase.from("ingredients").delete().in("meal_id", meals.map((m) => m.id));
        await supabase.from("meals").delete().eq("user_id", userId);
      }
      await supabase.from("weights").delete().eq("user_id", userId);
      await supabase.from("water_logs").delete().eq("user_id", userId);
      await refreshData();
    } catch (err) {
      console.error("Failed to reset all data", err);
      alert("Failed to reset data, please check console.");
    }
  };


  const activePlan = profile.customCaloriePlan;

  return (
    <div className="px-5 pt-14 pb-28">
      <h1 className="text-[28px] font-bold tracking-tight mb-6">Settings</h1>

      {/* Profile Card */}
      <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-5 mb-4">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-14 h-14 rounded-full bg-[#39FF14]/10 border border-[#39FF14]/30 flex items-center justify-center">
            <User size={24} className="text-[#39FF14]" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-lg">{profile.name || "User"}</p>
            <p className="text-[#5A5A5A] text-sm">{profile.sex === "male" ? "Male" : "Female"} · {profile.age}y · {profile.activity}</p>
            {user?.email && <p className="text-[#5A5A5A] text-[11px] mt-0.5">{user.email}</p>}
          </div>
          <button onClick={startProfileEdit} className="px-3 py-1.5 rounded-lg bg-[#1C1C1C] border border-[#2A2A2A] text-xs font-bold">Edit</button>
        </div>
        <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#1F1F1F]">
          <div className="text-center">
            <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Height</p>
            <p className="font-semibold text-sm mt-1">
              {profile.lengthUnit === "ftIn" ? (() => { const { ft, inch } = cmToFtIn(profile.heightCm); return `${ft}'${inch}"`; })() : `${profile.heightCm} cm`}
            </p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Weight</p>
            <p className="font-semibold text-sm mt-1">{profile.weightUnit === "lbs" ? kgToLbs(profile.weightKg) : profile.weightKg} {profile.weightUnit}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">Goal</p>
            <p className="font-semibold text-sm mt-1 capitalize">{profile.goal}</p>
          </div>
        </div>
      </div>

      {/* Nutrition Goals */}
      <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-5 mb-4">
        <h2 className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A] mb-4">Daily Targets</h2>
        <div className="grid grid-cols-2 gap-3">
          {[
            { l: "Calories", v: `${goals.calories} kcal`, c: "#39FF14" },
            { l: "Protein", v: `${goals.protein}g`, c: "#39FF14" },
            { l: "Carbs", v: `${goals.carbs}g`, c: "#00D4FF" },
            { l: "Fat", v: `${goals.fat}g`, c: "#FF6B35" },
          ].map((g) => (
            <div key={g.l} className="bg-[#1C1C1C] rounded-xl p-3">
              <p className="text-[10px] text-[#5A5A5A] font-bold uppercase">{g.l}</p>
              <p className="font-bold text-lg mt-1" style={{ color: g.c }}>{g.v}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Custom Calorie Plan */}
      <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A]">Calorie Plan</h2>
          <Target size={14} className="text-[#FFB020]" />
        </div>
        {activePlan ? (
          <div>
            <p className="text-sm mb-1">{activePlan.startCal} → {activePlan.endCal} kcal</p>
            <p className="text-xs text-[#5A5A5A] mb-3">{Math.max(0, Math.ceil((activePlan.endTs - Date.now()) / 86400000))} days remaining</p>
            <button onClick={cancelCaloriePlan} className="text-xs text-[#FF4444] font-bold">Cancel plan</button>
          </div>
        ) : (
          <div>
            <p className="text-xs text-[#5A5A5A] mb-3">Gradually ramp your calorie target over time.</p>
            <button onClick={() => { setPlanStart(String(goals.calories)); setPlanEnd(String(goals.calories)); setShowCaloriePlan(true); }}
              className="px-4 py-2 rounded-lg bg-[#FFB020]/10 border border-[#FFB020]/30 text-[#FFB020] text-xs font-bold">Set up plan</button>
          </div>
        )}
      </div>

      {/* Micronutrient Management */}
      <button onClick={() => setShowMicroModal(true)} className="w-full flex items-center gap-3 bg-[#141414] rounded-xl border border-[#1F1F1F] p-4 hover:bg-[#1C1C1C] transition-colors mb-2">
        <Zap size={18} className="text-[#39FF14]" />
        <span className="flex-1 text-left font-semibold text-sm">Pinned micronutrients</span>
        <span className="text-xs text-[#5A5A5A]">{(profile.pinnedMicros ?? []).length}/5</span>
        <ChevronRight size={16} className="text-[#5A5A5A]" />
      </button>

      {/* Day Start Hour */}
      <div className="bg-[#141414] rounded-xl border border-[#1F1F1F] p-4 mb-2">
        <div className="flex items-center gap-2 mb-3">
          <Clock size={16} className="text-[#00D4FF]" />
          <span className="text-sm font-semibold">Day starts at</span>
        </div>
        <div className="flex gap-2">
          {DAY_HOURS.map((h) => (
            <button key={h} onClick={() => updateProfile({ dayStartHour: h })}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors ${profile.dayStartHour === h ? "bg-[#39FF14] text-black" : "bg-[#1C1C1C] text-[#5A5A5A]"}`}>
              {h}:00
            </button>
          ))}
        </div>
      </div>

      {/* Reminders */}
      <div className="bg-[#141414] rounded-xl border border-[#1F1F1F] p-4 mb-2">
        <div className="flex items-center gap-2 mb-3">
          <Bell size={16} className="text-[#FFB020]" />
          <span className="text-sm font-semibold">Reminders</span>
        </div>
        <div className="space-y-3">
          {[
            { key: "midDay" as const, label: "Mid-day check-in" },
            { key: "endOfWindow" as const, label: "End-of-window nudge" },
            { key: "endOfDay" as const, label: "End-of-day summary" },
          ].map((r) => (
            <div key={r.key} className="flex items-center justify-between">
              <span className="text-sm text-[#9A9A9A]">{r.label}</span>
              <button onClick={() => updateProfile({ reminders: { ...profile.reminders, [r.key]: !profile.reminders[r.key] } })}
                className={`w-10 h-6 rounded-full transition-colors relative ${profile.reminders[r.key] ? "bg-[#39FF14]" : "bg-[#2A2A2A]"}`}>
                <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${profile.reminders[r.key] ? "translate-x-[18px]" : "translate-x-0.5"}`} />
              </button>
            </div>
          ))}
        </div>
        {/* AI Suggestion toggle */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#1F1F1F]">
          <span className="text-sm text-[#9A9A9A]">AI food suggestions</span>
          <button onClick={() => updateProfile({ aiSuggestions: !profile.aiSuggestions })}
            className={`w-10 h-6 rounded-full transition-colors relative ${profile.aiSuggestions ? "bg-[#39FF14]" : "bg-[#2A2A2A]"}`}>
            <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${profile.aiSuggestions ? "translate-x-[18px]" : "translate-x-0.5"}`} />
          </button>
        </div>
      </div>

      {/* Voice Language */}
      <button onClick={() => setShowLangModal(true)} className="w-full flex items-center gap-3 bg-[#141414] rounded-xl border border-[#1F1F1F] p-4 hover:bg-[#1C1C1C] transition-colors mb-2">
        <Globe size={18} className="text-[#00D4FF]" />
        <span className="flex-1 text-left font-semibold text-sm">Voice input language</span>
        <span className="text-xs text-[#5A5A5A]">{LANGUAGES.find((l) => l.code === profile.inputLanguage)?.label ?? "Auto"}</span>
        <ChevronRight size={16} className="text-[#5A5A5A]" />
      </button>

      {/* Quick Actions */}
      <div className="space-y-2 my-4">
        <button onClick={() => setShowWeightModal(true)} className="w-full flex items-center gap-3 bg-[#141414] rounded-xl border border-[#1F1F1F] p-4 hover:bg-[#1C1C1C] transition-colors">
          <Scale size={18} className="text-[#00D4FF]" /><span className="flex-1 text-left font-semibold text-sm">Log Weight</span><ChevronRight size={16} className="text-[#5A5A5A]" />
        </button>
        <button onClick={() => { downloadFile(mealsToCsv(meals), `nutrivoice-meals-${new Date().toISOString().slice(0, 10)}.csv`); }}
          className="w-full flex items-center gap-3 bg-[#141414] rounded-xl border border-[#1F1F1F] p-4 hover:bg-[#1C1C1C] transition-colors">
          <Download size={18} className="text-[#FFB020]" /><span className="flex-1 text-left font-semibold text-sm">Export Meals CSV</span><ChevronRight size={16} className="text-[#5A5A5A]" />
        </button>
        <button onClick={() => { downloadFile(weightsToCsv(weights), `nutrivoice-weights-${new Date().toISOString().slice(0, 10)}.csv`); }}
          className="w-full flex items-center gap-3 bg-[#141414] rounded-xl border border-[#1F1F1F] p-4 hover:bg-[#1C1C1C] transition-colors">
          <Download size={18} className="text-[#FFB020]" /><span className="flex-1 text-left font-semibold text-sm">Export Weights CSV</span><ChevronRight size={16} className="text-[#5A5A5A]" />
        </button>
      </div>

      {/* Saved Templates */}
      <button onClick={() => setShowTemplates(true)} className="w-full flex items-center gap-3 bg-[#141414] rounded-xl border border-[#1F1F1F] p-4 hover:bg-[#1C1C1C] transition-colors mb-2">
        <Bookmark size={18} className="text-[#39FF14]" />
        <span className="flex-1 text-left font-semibold text-sm">Saved Templates</span>
        <span className="text-xs text-[#5A5A5A]">{templates.length} / 20</span>
        <ChevronRight size={16} className="text-[#5A5A5A]" />
      </button>

      {/* Water Target */}
      <div className="bg-[#141414] rounded-xl border border-[#1F1F1F] p-4 mb-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Water target</span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={profile.waterTargetMl ?? goals.water}
              onChange={(e) => {
                const v = parseInt(e.target.value);
                if (v > 0) updateProfile({ waterTargetMl: v });
              }}
              className="w-20 h-9 rounded-lg bg-[#1C1C1C] border border-[#2A2A2A] text-white px-3 text-sm text-right focus:outline-none focus:border-[#39FF14]/50"
            />
            <span className="text-xs text-[#5A5A5A]">ml</span>
            {profile.waterTargetMl && (
              <button onClick={() => updateProfile({ waterTargetMl: null })}
                className="text-xs text-[#00D4FF] font-semibold">Auto</button>
            )}
          </div>
        </div>
        {!profile.waterTargetMl && (
          <p className="text-[10px] text-[#5A5A5A] mt-1">Auto-calculated: {goals.water}ml (35 ml × {Math.round(profile.weightKg)}kg)</p>
        )}
      </div>

      {/* Units */}
      <div className="bg-[#141414] rounded-[18px] border border-[#1F1F1F] p-5 mb-4">
        <h2 className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A] mb-4">Units</h2>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm">Weight unit</span>
          <div className="flex rounded-lg overflow-hidden border border-[#2A2A2A]">
            {(["kg", "lbs"] as const).map((u) => (
              <button key={u} onClick={() => updateProfile({ weightUnit: u })}
                className={`px-4 py-1.5 text-xs font-bold ${profile.weightUnit === u ? "bg-[#39FF14] text-black" : "bg-[#1C1C1C] text-[#5A5A5A]"}`}>{u}</button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm">Height unit</span>
          <div className="flex rounded-lg overflow-hidden border border-[#2A2A2A]">
            {(["cm", "ftIn"] as const).map((u) => (
              <button key={u} onClick={() => updateProfile({ lengthUnit: u })}
                className={`px-4 py-1.5 text-xs font-bold ${profile.lengthUnit === u ? "bg-[#39FF14] text-black" : "bg-[#1C1C1C] text-[#5A5A5A]"}`}>{u === "ftIn" ? "ft/in" : u}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="space-y-2 mb-4">
        <button onClick={resetAllData}
          className="w-full flex items-center justify-center gap-2 h-[48px] rounded-xl border border-[#FF4444]/30 text-[#FF4444] font-bold text-sm hover:bg-[#FF4444]/10 transition-colors">
          <Trash2 size={16} /> Reset all data
        </button>
        <button onClick={() => setShowDeleteAccount(true)}
          className="w-full flex items-center justify-center gap-2 h-[48px] rounded-xl bg-[#FF4444]/10 border border-[#FF4444]/30 text-[#FF4444] font-bold text-sm hover:bg-[#FF4444]/20 transition-colors">
          <AlertTriangle size={16} /> Delete Account
        </button>
      </div>

      {/* Sign Out */}
      <button onClick={signOut}
        className="w-full flex items-center justify-center gap-2 h-[52px] rounded-2xl border border-[#FF4444]/30 text-[#FF4444] font-bold text-sm hover:bg-[#FF4444]/10 transition-colors">
        <LogOut size={18} /> Sign out
      </button>

      {/* === MODALS === */}

      {/* Weight Modal */}
      {showWeightModal && <Modal onClose={() => setShowWeightModal(false)}>
        <h3 className="text-lg font-bold mb-4">Log Weight</h3>
        <div className="flex items-center gap-3 mb-3">
          <input type="number" value={weightInput} onChange={(e) => setWeightInput(e.target.value)} placeholder={profile.weightUnit} autoFocus
            className="flex-1 h-12 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-white px-4 text-lg font-bold focus:outline-none focus:border-[#39FF14]/50" />
          <span className="text-[#5A5A5A] font-semibold">{profile.weightUnit}</span>
        </div>
        <input value={weightNote} onChange={(e) => setWeightNote(e.target.value)} placeholder="Note (optional, e.g. morning weight)"
          className="w-full h-10 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-white px-4 text-sm placeholder:text-[#5A5A5A] focus:outline-none focus:border-[#39FF14]/50 mb-5" />
        <div className="flex gap-3">
          <button onClick={() => { setShowWeightModal(false); setWeightNote(""); }} className="flex-1 h-11 rounded-xl border border-[#2A2A2A] font-semibold text-sm">Cancel</button>
          <button onClick={logWeight} className="flex-1 h-11 rounded-xl bg-[#39FF14] text-black font-bold text-sm">Save</button>
        </div>
      </Modal>}

      {/* Calorie Plan Modal */}
      {showCaloriePlan && <Modal onClose={() => setShowCaloriePlan(false)}>
        <h3 className="text-lg font-bold mb-4">Set Calorie Plan</h3>
        <div className="space-y-3 mb-5">
          <div>
            <label className="text-xs text-[#9A9A9A] font-bold uppercase block mb-1">Start (kcal)</label>
            <input type="number" value={planStart} onChange={(e) => setPlanStart(e.target.value)} className="w-full h-11 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-white px-4 font-semibold focus:outline-none focus:border-[#39FF14]/50" />
          </div>
          <div>
            <label className="text-xs text-[#9A9A9A] font-bold uppercase block mb-1">End (kcal)</label>
            <input type="number" value={planEnd} onChange={(e) => setPlanEnd(e.target.value)} className="w-full h-11 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-white px-4 font-semibold focus:outline-none focus:border-[#39FF14]/50" />
          </div>
          <div>
            <label className="text-xs text-[#9A9A9A] font-bold uppercase block mb-1">Over (days)</label>
            <input type="number" value={planDays} onChange={(e) => setPlanDays(e.target.value)} className="w-full h-11 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-white px-4 font-semibold focus:outline-none focus:border-[#39FF14]/50" />
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowCaloriePlan(false)} className="flex-1 h-11 rounded-xl border border-[#2A2A2A] font-semibold text-sm">Cancel</button>
          <button onClick={saveCaloriePlan} className="flex-1 h-11 rounded-xl bg-[#39FF14] text-black font-bold text-sm">Start Plan</button>
        </div>
      </Modal>}

      {/* Micro Management Modal */}
      {showMicroModal && <Modal onClose={() => setShowMicroModal(false)}>
        <h3 className="text-lg font-bold mb-1">Pinned Micronutrients</h3>
        <p className="text-xs text-[#5A5A5A] mb-4">Choose up to 5 to show on your dashboard.</p>
        <div className="space-y-2">
          {(Object.keys(RDV) as MicroKey[]).map((key) => {
            const active = (profile.pinnedMicros ?? []).includes(key);
            return (
              <button key={key} onClick={() => toggleMicro(key)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-colors ${active ? "border-[#39FF14]/30 bg-[#39FF14]/5" : "border-[#1F1F1F] bg-[#1C1C1C]"}`}>
                <div className={`w-5 h-5 rounded flex items-center justify-center ${active ? "bg-[#39FF14]" : "bg-[#2A2A2A]"}`}>
                  {active && <Check size={12} className="text-black" />}
                </div>
                <span className="flex-1 text-left text-sm font-medium">{RDV[key].label}</span>
                <span className="text-xs text-[#5A5A5A]">{RDV[key].value} {RDV[key].unit}/day</span>
              </button>
            );
          })}
        </div>
        <button onClick={() => setShowMicroModal(false)} className="w-full mt-4 h-11 rounded-xl bg-[#39FF14] text-black font-bold text-sm">Done</button>
      </Modal>}

      {/* Language Modal */}
      {showLangModal && <Modal onClose={() => setShowLangModal(false)}>
        <h3 className="text-lg font-bold mb-4">Voice Input Language</h3>
        <div className="space-y-1">
          {LANGUAGES.map((l) => (
            <button key={l.code} onClick={async () => { await updateProfile({ inputLanguage: l.code }); setShowLangModal(false); }}
              className={`w-full flex items-center gap-3 p-3 rounded-xl transition-colors ${profile.inputLanguage === l.code ? "bg-[#39FF14]/10 border border-[#39FF14]/30" : "hover:bg-[#1C1C1C]"}`}>
              <span className="flex-1 text-sm font-medium text-left">{l.label}</span>
              {profile.inputLanguage === l.code && <Check size={16} className="text-[#39FF14]" />}
            </button>
          ))}
        </div>
      </Modal>}

      {/* Profile Edit Modal */}
      {showProfileEdit && <Modal onClose={() => setShowProfileEdit(false)}>
        <h3 className="text-lg font-bold mb-4">Edit Profile</h3>
        <div className="space-y-3 mb-5">
          <div>
            <label className="text-xs text-[#9A9A9A] font-bold uppercase block mb-1">Name</label>
            <input value={editName} onChange={(e) => setEditName(e.target.value)}
              className="w-full h-11 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-white px-4 font-semibold focus:outline-none focus:border-[#39FF14]/50" />
          </div>
          <div>
            <label className="text-xs text-[#9A9A9A] font-bold uppercase block mb-1">Sex</label>
            <div className="flex gap-2">
              {(["male", "female"] as Sex[]).map((s) => (
                <button key={s} onClick={() => setEditSex(s)}
                  className={`flex-1 h-10 rounded-lg font-bold text-xs capitalize ${editSex === s ? "bg-[#39FF14] text-black" : "bg-[#1C1C1C] text-[#5A5A5A]"}`}>{s}</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[#9A9A9A] font-bold uppercase block mb-1">Age</label>
              <input type="number" value={editAge} onChange={(e) => setEditAge(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-white px-4 font-semibold focus:outline-none focus:border-[#39FF14]/50" />
            </div>
            <div>
              <label className="text-xs text-[#9A9A9A] font-bold uppercase block mb-1">Height (cm)</label>
              <input type="number" value={editHeightCm} onChange={(e) => setEditHeightCm(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-white px-4 font-semibold focus:outline-none focus:border-[#39FF14]/50" />
            </div>
          </div>
          <div>
            <label className="text-xs text-[#9A9A9A] font-bold uppercase block mb-1">Activity</label>
            <div className="flex gap-1.5 flex-wrap">
              {(["sedentary", "light", "moderate", "active", "athlete"] as Activity[]).map((a) => (
                <button key={a} onClick={() => setEditActivity(a)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize ${editActivity === a ? "bg-[#39FF14] text-black" : "bg-[#1C1C1C] text-[#5A5A5A]"}`}>{a}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-[#9A9A9A] font-bold uppercase block mb-1">Goal</label>
            <div className="flex gap-2">
              {(["lose", "maintain", "gain"] as Goal[]).map((g) => (
                <button key={g} onClick={() => setEditGoal(g)}
                  className={`flex-1 h-10 rounded-lg font-bold text-xs capitalize ${editGoal === g ? "bg-[#39FF14] text-black" : "bg-[#1C1C1C] text-[#5A5A5A]"}`}>{g}</button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowProfileEdit(false)} className="flex-1 h-11 rounded-xl border border-[#2A2A2A] font-semibold text-sm">Cancel</button>
          <button onClick={saveProfileEdit} className="flex-1 h-11 rounded-xl bg-[#39FF14] text-black font-bold text-sm">Save</button>
        </div>
      </Modal>}

      {/* Template Management Modal */}
      {showTemplates && <Modal onClose={() => setShowTemplates(false)}>
        <h3 className="text-lg font-bold mb-4">Saved Templates</h3>
        {templates.length === 0 ? (
          <p className="text-sm text-[#5A5A5A] text-center py-6">No saved templates yet. Save a meal as a template from the meal detail page.</p>
        ) : (
          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {templates.map((t) => (
              <div key={t.id} className="flex items-center gap-3 p-3 rounded-xl bg-[#1C1C1C] border border-[#1F1F1F]">
                <Bookmark size={16} className="text-[#39FF14] flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{t.name}</p>
                  <p className="text-[11px] text-[#5A5A5A]">{Math.round(t.totals.calories)} kcal · {t.ingredients.length} ingredients</p>
                </div>
                <button onClick={async () => {
                  if (confirm(`Delete template "${t.name}"?`)) {
                    await deleteMeal(t.id);
                  }
                }} className="w-8 h-8 rounded-lg bg-[#FF4444]/10 flex items-center justify-center flex-shrink-0 hover:bg-[#FF4444]/20 transition-colors">
                  <Trash2 size={14} className="text-[#FF4444]" />
                </button>
              </div>
            ))}
          </div>
        )}
        <button onClick={() => setShowTemplates(false)} className="w-full mt-4 h-11 rounded-xl bg-[#39FF14] text-black font-bold text-sm">Done</button>
      </Modal>}

      {/* Delete Account Modal */}
      {showDeleteAccount && <Modal onClose={() => { setShowDeleteAccount(false); setDeleteConfirmText(""); }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-[#FF4444]/10 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={20} className="text-[#FF4444]" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#FF4444]">Delete Account</h3>
            <p className="text-xs text-[#5A5A5A]">This action cannot be undone</p>
          </div>
        </div>
        <p className="text-sm text-[#9A9A9A] mb-4">This will permanently delete your account and all your data including meals, templates, weight history, and settings.</p>
        <div className="mb-4">
          <label className="text-xs text-[#9A9A9A] font-bold uppercase block mb-1.5">Type DELETE to confirm</label>
          <input value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} placeholder="DELETE"
            className="w-full h-11 rounded-xl bg-[#1C1C1C] border border-[#FF4444]/30 text-white px-4 font-semibold focus:outline-none focus:border-[#FF4444]/50" />
        </div>
        <div className="flex gap-3">
          <button onClick={() => { setShowDeleteAccount(false); setDeleteConfirmText(""); }} className="flex-1 h-11 rounded-xl border border-[#2A2A2A] font-semibold text-sm">Cancel</button>
          <button disabled={deleteConfirmText !== "DELETE" || deleting}
            onClick={async () => {
              setDeleting(true);
              try {
                const res = await fetch("/api/delete-account", { method: "POST" });
                if (res.ok) { router.push("/login"); }
                else { alert("Failed to delete account. Please try again."); setDeleting(false); }
              } catch { alert("Failed to delete account."); setDeleting(false); }
            }}
            className="flex-1 h-11 rounded-xl bg-[#FF4444] text-white font-bold text-sm disabled:opacity-40 transition-opacity">{deleting ? "Deleting…" : "Delete Forever"}</button>
        </div>
      </Modal>}
    </div>
  );
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center px-0 sm:px-5" onClick={onClose}>
      <div className="bg-[#141414] rounded-t-[22px] sm:rounded-[22px] border border-[#2A2A2A] p-6 w-full max-w-[420px] max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
