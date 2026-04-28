"use client";

import { useNutri } from "@/contexts/NutriProvider";
import { fmtTime } from "@/lib/nutrition";
import { scaleIngredient, sumTotals } from "@/lib/scaleIngredient";
import { analyzeMeal } from "@/lib/api";
import { SUPPLEMENTS, type SupplementPreset } from "@/data/supplements";
import type { Ingredient } from "@/types/nutrition";
import {
  ArrowLeft, Trash2, Bookmark, Pencil, Check, Home, CheckCircle,
  Plus, Minus, X, ChevronDown, ChevronUp, Zap, Search, Edit3, Loader2,
} from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

export default function MealDetailPage() {
  const { meals, deleteMeal, updateMeal, saveTemplate, templates } = useNutri();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFresh = searchParams.get("fresh") === "1";

  const [editingName, setEditingName] = useState(false);
  const [mealName, setMealName] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [savedTpl, setSavedTpl] = useState(false);

  // Add-item modal state
  const [showAdd, setShowAdd] = useState(false);
  const [addMode, setAddMode] = useState<"choose" | "supplement" | "text">("choose");
  const [textInput, setTextInput] = useState("");
  const [analysing, setAnalysing] = useState(false);
  const [suppFilter, setSuppFilter] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  const meal = useMemo(() => meals.find((m) => m.id === id), [meals, id]);

  if (!meal)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-[#5A5A5A]">Meal not found</p>
      </div>
    );

  // Initialize note on first render
  const noteValue = note ?? meal.note ?? "";

  // --- Ingredient operations ---
  const updateQty = (idx: number, newQty: number) => {
    if (newQty <= 0) return;
    const ratio = newQty / Math.max(0.01, meal.ingredients[idx]!.quantity);
    const ings = meal.ingredients.map((ing, i) =>
      i === idx ? scaleIngredient(ing, ratio, newQty) : ing
    );
    void updateMeal(meal.id, { ingredients: ings, totals: sumTotals(ings) });
  };

  const removeIng = (idx: number) => {
    const ings = meal.ingredients.filter((_, i) => i !== idx);
    void updateMeal(meal.id, { ingredients: ings, totals: sumTotals(ings) });
    setExpanded(null);
  };

  // --- Add item ---
  const closeAdd = () => {
    setShowAdd(false);
    setAddMode("choose");
    setTextInput("");
    setSuppFilter("");
    setAddError(null);
  };

  const addSupplement = (preset: SupplementPreset) => {
    const ing: Ingredient = {
      name: preset.name,
      quantity: preset.defaultAmount,
      unit: preset.unit,
      ...preset.ingredient,
    };
    const ings = [...meal.ingredients, ing];
    void updateMeal(meal.id, { ingredients: ings, totals: sumTotals(ings) });
    closeAdd();
  };

  const addFromText = async () => {
    const t = textInput.trim();
    if (!t) return;
    setAnalysing(true);
    setAddError(null);
    try {
      const result = await analyzeMeal({ text: t });
      const newItems = result.ingredients ?? [];
      if (newItems.length === 0) {
        setAddError("Nothing recognised. Try being more specific (e.g. \"1 banana\").");
      } else {
        const ings = [...meal.ingredients, ...newItems];
        await updateMeal(meal.id, { ingredients: ings, totals: sumTotals(ings) });
        closeAdd();
      }
    } catch {
      setAddError("Analysis failed. Please try again.");
    } finally {
      setAnalysing(false);
    }
  };

  const filteredSupps = useMemo(() => {
    const q = suppFilter.toLowerCase().trim();
    if (!q) return SUPPLEMENTS;
    return SUPPLEMENTS.filter(
      (s) => s.name.toLowerCase().includes(q) || s.category.includes(q)
    );
  }, [suppFilter]);

  // --- Other actions ---
  const startEditName = () => { setMealName(meal.name); setEditingName(true); };
  const saveName = async () => { await updateMeal(meal.id, { name: mealName }); setEditingName(false); };
  const saveNote = () => { void updateMeal(meal.id, { note: noteValue.trim() }); };
  const handleDelete = async () => { if (confirm("Delete this meal?")) { await deleteMeal(meal.id); router.push("/"); } };
  const handleSaveTemplate = async () => {
    if (templates.length >= 20) { alert("You can save up to 20 templates. Delete one in Settings first."); return; }
    await saveTemplate(meal); setSavedTpl(true);
  };
  const handleDone = () => { router.push("/"); };

  const qtyStep = (ing: Ingredient) => {
    if (ing.unit === "g" || ing.unit === "ml") return 10;
    if (ing.quantity < 5) return 0.5;
    return 1;
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] px-5 pt-14 pb-28">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => router.back()} className="w-10 h-10 rounded-full bg-[#141414] flex items-center justify-center">
          <ArrowLeft size={20} />
        </button>
        <div className="flex items-center gap-2">
          <button onClick={handleSaveTemplate} className={`w-10 h-10 rounded-full bg-[#141414] flex items-center justify-center ${savedTpl ? "text-[#39FF14]" : ""}`}>
            <Bookmark size={18} />
          </button>
          <button onClick={startEditName} className="w-10 h-10 rounded-full bg-[#141414] flex items-center justify-center">
            <Pencil size={18} />
          </button>
          <button onClick={handleDelete} className="w-10 h-10 rounded-full bg-[#141414] flex items-center justify-center text-[#FF4444]">
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* Fresh meal banner */}
      {isFresh && (
        <div className="bg-[#39FF14]/10 border border-[#39FF14]/30 rounded-[18px] p-4 mb-5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#39FF14]/20 flex items-center justify-center flex-shrink-0">
            <Check size={18} className="text-[#39FF14]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm text-[#39FF14]">Review your analysis</p>
            <p className="text-[#9A9A9A] text-xs mt-0.5">Confirm the ingredients and nutritional info below are correct.</p>
          </div>
        </div>
      )}

      {/* Meal name */}
      {editingName ? (
        <div className="flex items-center gap-3 mb-6">
          <input autoFocus value={mealName} onChange={(e) => setMealName(e.target.value)}
            className="flex-1 h-12 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-white px-4 font-bold focus:outline-none focus:border-[#39FF14]/50"
          />
          <button onClick={saveName} className="h-12 px-5 rounded-xl bg-[#39FF14] text-black font-bold text-sm">Save</button>
          <button onClick={() => setEditingName(false)} className="h-12 px-4 rounded-xl border border-[#2A2A2A] text-sm font-semibold">Cancel</button>
        </div>
      ) : (
        <div className="mb-6">
          <h1 className="text-[26px] font-bold">{meal.name}</h1>
          <p className="text-[#5A5A5A] text-sm mt-1">{fmtTime(meal.loggedAt)} · {meal.ingredients.length} ingredients</p>
        </div>
      )}

      {/* Totals */}
      <div className="grid grid-cols-5 gap-2 mb-6">
        {[
          { l: "Calories", v: meal.totals.calories, u: "kcal", c: "#39FF14" },
          { l: "Protein", v: meal.totals.protein, u: "g", c: "#39FF14" },
          { l: "Carbs", v: meal.totals.carbs, u: "g", c: "#00D4FF" },
          { l: "Fat", v: meal.totals.fat, u: "g", c: "#FF6B35" },
          { l: "Fibre", v: meal.totals.fibre, u: "g", c: "#FFB020" },
        ].map((m) => (
          <div key={m.l} className="bg-[#141414] rounded-xl border border-[#1F1F1F] p-2.5 text-center">
            <p className="text-[9px] text-[#5A5A5A] font-bold uppercase tracking-wider">{m.l}</p>
            <p className="text-base font-bold mt-0.5" style={{ color: m.c }}>{Math.round(m.v)}</p>
            <p className="text-[9px] text-[#5A5A5A]">{m.u}</p>
          </div>
        ))}
      </div>

      {/* Ingredients */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A]">Ingredients</h2>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#39FF14]/10 border border-[#39FF14]/30 text-[#39FF14] text-xs font-bold">
          <Plus size={14} /> Add
        </button>
      </div>
      <div className="space-y-2 mb-6">
        {meal.ingredients.map((ing, i) => {
          const isExpanded = expanded === i;
          const step = qtyStep(ing);
          return (
            <div key={ing.id ?? i} className="bg-[#141414] rounded-xl border border-[#1F1F1F] overflow-hidden">
              {/* Header row */}
              <button onClick={() => setExpanded(isExpanded ? null : i)} className="w-full flex items-center gap-3 p-4">
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[15px] truncate">{ing.name}</span>
                    {ing.isSupplement && <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#39FF14]/10 text-[#39FF14]">Supp</span>}
                    {ing.confidence !== "high" && (
                      <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${ing.confidence === "medium" ? "bg-[#FFB020]/10 text-[#FFB020]" : "bg-[#FF6B35]/10 text-[#FF6B35]"}`}>
                        {ing.confidence}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#5A5A5A] mt-1">
                    {Math.round(ing.calories)} kcal · P: {Math.round(ing.protein)}g · C: {Math.round(ing.carbs)}g · F: {Math.round(ing.fat)}g
                  </p>
                </div>
                <span className="text-sm text-[#9A9A9A] font-medium flex-shrink-0">{ing.quantity} {ing.unit}</span>
                {isExpanded ? <ChevronUp size={16} className="text-[#5A5A5A]" /> : <ChevronDown size={16} className="text-[#5A5A5A]" />}
              </button>

              {/* Expanded detail */}
              {isExpanded && (
                <div className="px-4 pb-4 pt-1 border-t border-[#1F1F1F]">
                  {/* Quantity controls */}
                  <div className="flex items-center gap-3 mb-4">
                    <button onClick={() => updateQty(i, Math.max(step, ing.quantity - step))}
                      className="w-10 h-10 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] flex items-center justify-center active:scale-95 transition-transform">
                      <Minus size={16} />
                    </button>
                    <div className="flex-1 text-center">
                      <span className="text-xl font-bold">{ing.quantity}</span>
                      <span className="text-sm text-[#5A5A5A] ml-1">{ing.unit}</span>
                    </div>
                    <button onClick={() => updateQty(i, ing.quantity + step)}
                      className="w-10 h-10 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] flex items-center justify-center active:scale-95 transition-transform">
                      <Plus size={16} />
                    </button>
                  </div>

                  {/* Detailed micro grid */}
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {[
                      { l: "Protein", v: ing.protein, u: "g" },
                      { l: "Carbs", v: ing.carbs, u: "g" },
                      { l: "Fat", v: ing.fat, u: "g" },
                      { l: "Sugar", v: ing.sugar, u: "g" },
                      { l: "Sat Fat", v: ing.satFat, u: "g" },
                      { l: "Fibre", v: ing.fibre, u: "g" },
                      { l: "Sodium", v: ing.sodium, u: "mg" },
                      { l: "Iron", v: ing.iron, u: "mg" },
                      { l: "Calcium", v: ing.calcium, u: "mg" },
                      { l: "Vit C", v: ing.vitaminC, u: "mg" },
                      { l: "Vit D", v: ing.vitaminD, u: "mcg" },
                      { l: "B12", v: ing.b12, u: "mcg" },
                      { l: "Magnesium", v: ing.magnesium, u: "mg" },
                      { l: "Zinc", v: ing.zinc, u: "mg" },
                      { l: "Omega-3", v: ing.omega3, u: "g" },
                    ].map((m) => (
                      <div key={m.l} className="bg-[#1C1C1C] rounded-lg px-2.5 py-2 text-center">
                        <p className="text-[9px] text-[#5A5A5A] font-bold uppercase">{m.l}</p>
                        <p className="text-xs font-semibold mt-0.5">{m.v > 0 ? m.v.toFixed(1) : "—"} <span className="text-[#5A5A5A]">{m.u}</span></p>
                      </div>
                    ))}
                  </div>

                  {/* Remove button */}
                  <button onClick={() => { if (confirm(`Remove ${ing.name}?`)) removeIng(i); }}
                    className="w-full flex items-center justify-center gap-2 h-10 rounded-xl border border-[#FF4444]/30 text-[#FF4444] text-xs font-bold hover:bg-[#FF4444]/10 transition-colors">
                    <Trash2 size={14} /> Remove ingredient
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Note (always visible) */}
      <div className="mb-6">
        <h2 className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A] mb-3">Note</h2>
        <textarea
          value={noteValue}
          onChange={(e) => setNote(e.target.value)}
          onBlur={saveNote}
          placeholder="Add a note…"
          className="w-full h-20 rounded-xl bg-[#141414] border border-[#1F1F1F] text-white px-4 py-3 text-sm placeholder:text-[#5A5A5A] focus:outline-none focus:border-[#39FF14]/50 resize-none"
        />
      </div>

      {/* Confirm / Go Home button */}
      <button
        onClick={handleDone}
        className={`w-full h-[56px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2 mb-8 transition-all active:scale-[0.98] ${
          isFresh
            ? "bg-[#39FF14] text-black shadow-[0_0_30px_rgba(57,255,20,0.3)]"
            : "bg-[#141414] border border-[#1F1F1F] text-white hover:bg-[#1C1C1C]"
        }`}
      >
        {isFresh ? <CheckCircle size={18} /> : <Home size={18} />}
        {isFresh ? "Confirm & Log Meal" : "Back to Dashboard"}
      </button>

      {/* ====== Add Item Modal ====== */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center" onClick={closeAdd}>
          <div className="bg-[#141414] rounded-t-[22px] sm:rounded-[22px] border border-[#2A2A2A] p-6 w-full max-w-[420px] max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold">Add item</h3>
              <button onClick={closeAdd} className="w-9 h-9 rounded-full bg-[#1C1C1C] flex items-center justify-center"><X size={18} /></button>
            </div>

            {addMode === "choose" && (
              <div className="space-y-3">
                <button onClick={() => setAddMode("supplement")}
                  className="w-full flex items-center gap-4 p-4 rounded-xl border border-[#39FF14]/30 bg-[#1C1C1C] hover:bg-[#222] transition-colors">
                  <div className="w-10 h-10 rounded-full bg-[#39FF14]/10 flex items-center justify-center"><Zap size={20} className="text-[#39FF14]" /></div>
                  <div className="text-left"><p className="font-semibold">Supplement</p><p className="text-xs text-[#5A5A5A]">Choose from preset supplements</p></div>
                </button>
                <button onClick={() => setAddMode("text")}
                  className="w-full flex items-center gap-4 p-4 rounded-xl border border-[#1F1F1F] bg-[#1C1C1C] hover:bg-[#222] transition-colors">
                  <div className="w-10 h-10 rounded-full bg-[#00D4FF]/10 flex items-center justify-center"><Edit3 size={20} className="text-[#00D4FF]" /></div>
                  <div className="text-left"><p className="font-semibold">Describe in words</p><p className="text-xs text-[#5A5A5A]">Type what you ate and we&apos;ll analyse it</p></div>
                </button>
              </div>
            )}

            {addMode === "supplement" && (
              <div>
                <div className="relative mb-4">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A5A5A]" />
                  <input autoFocus value={suppFilter} onChange={(e) => setSuppFilter(e.target.value)} placeholder="Search supplements…"
                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-sm text-white placeholder:text-[#5A5A5A] focus:outline-none focus:border-[#39FF14]/50" />
                </div>
                <div className="space-y-1 max-h-[50vh] overflow-y-auto">
                  {filteredSupps.map((s) => (
                    <button key={s.id} onClick={() => addSupplement(s)}
                      className="w-full flex items-center gap-3 py-3 px-2 rounded-lg hover:bg-[#1C1C1C] transition-colors border-b border-[#1F1F1F] last:border-0">
                      <div className="w-8 h-8 rounded-full bg-[#39FF14]/10 flex items-center justify-center flex-shrink-0">
                        <Zap size={14} className="text-[#39FF14]" />
                      </div>
                      <div className="text-left flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate">{s.name}</p>
                        <p className="text-[11px] text-[#5A5A5A]">{s.defaultAmount} {s.unit} · {s.category}</p>
                      </div>
                      <Plus size={16} className="text-[#39FF14] flex-shrink-0" />
                    </button>
                  ))}
                  {filteredSupps.length === 0 && <p className="text-center text-[#5A5A5A] py-6 text-sm">No supplements match &quot;{suppFilter}&quot;</p>}
                </div>
                <button onClick={() => setAddMode("choose")} className="w-full mt-4 text-center text-[#5A5A5A] text-sm py-2">← Back</button>
              </div>
            )}

            {addMode === "text" && (
              <div>
                <textarea autoFocus value={textInput} onChange={(e) => setTextInput(e.target.value)}
                  placeholder="e.g. 1 banana, 2 eggs scrambled"
                  className="w-full min-h-[100px] rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] p-4 text-sm text-white placeholder:text-[#5A5A5A] focus:outline-none focus:border-[#39FF14]/50 resize-none mb-3"
                />
                {addError && <p className="text-[#FF4444] text-xs mb-3">{addError}</p>}
                <button onClick={addFromText} disabled={!textInput.trim() || analysing}
                  className={`w-full h-12 rounded-xl font-bold text-sm flex items-center justify-center gap-2 mb-3 ${textInput.trim() && !analysing ? "bg-[#39FF14] text-black" : "bg-[#1C1C1C] text-[#5A5A5A]"}`}>
                  {analysing ? <><Loader2 size={16} className="animate-spin" /> Analysing…</> : <><Zap size={16} /> Analyse & Add</>}
                </button>
                <button onClick={() => setAddMode("choose")} className="w-full text-center text-[#5A5A5A] text-sm py-2">← Back</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
