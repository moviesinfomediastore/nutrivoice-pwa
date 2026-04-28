"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { computeGoals, dayKey } from "@/lib/nutrition";
import type { Goals, Ingredient, Meal, MealTotals, MicroKey, Profile, WeightEntry } from "@/types/nutrition";
import { defaultReminders } from "@/types/nutrition";
import type { User } from "@supabase/supabase-js";

type NutriState = {
  ready: boolean;
  user: User | null;
  profile: Profile | null;
  goals: Goals | null;
  meals: Meal[];
  water: Record<string, number>;
  weights: WeightEntry[];
  templates: Meal[];
};

type NutriCtx = NutriState & {
  finishOnboarding: (data: Partial<Profile>) => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  addMeal: (m: Omit<Meal, "id">) => Promise<Meal>;
  updateMeal: (id: string, patch: Partial<Meal>) => Promise<void>;
  deleteMeal: (id: string) => Promise<void>;
  addWater: (ml: number) => Promise<void>;
  setWater: (day: string, ml: number) => Promise<void>;
  addWeight: (kg: number, note?: string) => Promise<void>;
  saveTemplate: (m: Meal) => Promise<void>;
  logFromTemplate: (t: Meal) => Promise<Meal>;
  signOut: () => Promise<void>;
  todaysMeals: Meal[];
  todaysTotals: { calories: number; protein: number; carbs: number; fat: number; fibre: number; micros: Record<MicroKey, number> };
  todaysWater: number;
  today: string;
  effectiveCalories: number;
  refreshData: () => Promise<void>;
};

const NutriContext = createContext<NutriCtx | null>(null);

export function useNutri() {
  const ctx = useContext(NutriContext);
  if (!ctx) throw new Error("useNutri must be used within NutriProvider");
  return ctx;
}

export function NutriProvider({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const [state, setState] = useState<NutriState>({
    ready: false, user: null, profile: null, goals: null,
    meals: [], water: {}, weights: [], templates: [],
  });

  // Load user and data on mount
  useEffect(() => {
    let loaded = false;

    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (loaded) return; // onAuthStateChange already handled it
      loaded = true;
      if (!user) {
        setState((s) => ({ ...s, ready: true }));
        return;
      }
      await loadAll(user);
    };
    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event: string, session: { user: User | null } | null) => {
      if (loaded && _event === 'INITIAL_SESSION') return; // skip if init() already ran
      loaded = true;
      if (session?.user) {
        await loadAll(session.user);
      } else {
        setState({ ready: true, user: null, profile: null, goals: null, meals: [], water: {}, weights: [], templates: [] });
      }
    });

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadAll = async (user: User) => {
    try {
      const [profileRes, mealsRes, weightsRes, waterRes, templatesRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("meals").select("*, ingredients(*)").eq("user_id", user.id).eq("is_template", false).order("logged_at", { ascending: false }).limit(500),
        supabase.from("weights").select("*").eq("user_id", user.id).order("date", { ascending: true }),
        supabase.from("water_logs").select("*").eq("user_id", user.id),
        supabase.from("meals").select("*, ingredients(*)").eq("user_id", user.id).eq("is_template", true),
      ]);

      const profile = profileRes.data ? mapProfile(profileRes.data) : null;
      const goals = profile ? computeGoals(profile) : null;
      const meals = (mealsRes.data ?? []).map(mapMeal);
      const weights = (weightsRes.data ?? []).map(mapWeight);
      const templates = (templatesRes.data ?? []).map(mapMeal);
      const water: Record<string, number> = {};
      (waterRes.data ?? []).forEach((w: { date: string; amount_ml: number }) => { water[w.date] = w.amount_ml; });

      setState({ ready: true, user, profile, goals, meals, water, weights, templates });
    } catch (err) {
      console.error("loadAll error:", err);
      setState((s) => ({ ...s, ready: true, user }));
    }
  };

  const refreshData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) await loadAll(user);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finishOnboarding = useCallback(async (data: Partial<Profile>) => {
    if (!state.user) return;
    const profileData = {
      id: state.user.id,
      name: data.name ?? "",
      sex: data.sex ?? "male",
      age: data.age ?? 25,
      height_cm: data.heightCm ?? 170,
      weight_kg: data.weightKg ?? 70,
      activity: data.activity ?? "moderate",
      goal: data.goal ?? "maintain",
      delta_kcal: data.deltaKcal ?? 400,
      protein_per_kg: data.proteinPerKg ?? 1.6,
      fat_percent: data.fatPercent ?? 25,
      day_start_hour: data.dayStartHour ?? 4,
      target_weight_kg: data.targetWeightKg ?? null,
      weight_unit: data.weightUnit ?? "kg",
      length_unit: data.lengthUnit ?? "cm",
      input_language: "auto",
      glass_size_ml: 250,
      show_glasses: true,
      water_target_ml: null,
      ai_suggestions: true,
      onboarded: true,
    };
    const { error } = await supabase.from("profiles").upsert(profileData);
    if (error) {
      console.error("finishOnboarding upsert error:", error);
      throw new Error(error.message || "Failed to save profile");
    }
    await refreshData();
  }, [state.user, supabase, refreshData]);

  const updateProfile = useCallback(async (patch: Partial<Profile>) => {
    if (!state.user) return;
    const dbPatch: Record<string, unknown> = {};
    if (patch.name !== undefined) dbPatch.name = patch.name;
    if (patch.sex !== undefined) dbPatch.sex = patch.sex;
    if (patch.age !== undefined) dbPatch.age = patch.age;
    if (patch.heightCm !== undefined) dbPatch.height_cm = patch.heightCm;
    if (patch.weightKg !== undefined) dbPatch.weight_kg = patch.weightKg;
    if (patch.activity !== undefined) dbPatch.activity = patch.activity;
    if (patch.goal !== undefined) dbPatch.goal = patch.goal;
    if (patch.deltaKcal !== undefined) dbPatch.delta_kcal = patch.deltaKcal;
    if (patch.proteinPerKg !== undefined) dbPatch.protein_per_kg = patch.proteinPerKg;
    if (patch.fatPercent !== undefined) dbPatch.fat_percent = patch.fatPercent;
    if (patch.dayStartHour !== undefined) dbPatch.day_start_hour = patch.dayStartHour;
    if (patch.targetWeightKg !== undefined) dbPatch.target_weight_kg = patch.targetWeightKg;
    if (patch.weightUnit !== undefined) dbPatch.weight_unit = patch.weightUnit;
    if (patch.lengthUnit !== undefined) dbPatch.length_unit = patch.lengthUnit;
    if (patch.inputLanguage !== undefined) dbPatch.input_language = patch.inputLanguage;
    if (patch.pinnedMicros !== undefined) dbPatch.pinned_micros = patch.pinnedMicros;
    if (patch.microTargets !== undefined) dbPatch.micro_targets = patch.microTargets;
    if (patch.customCaloriePlan !== undefined) dbPatch.custom_calorie_plan = patch.customCaloriePlan;
    if (patch.reminders !== undefined) dbPatch.reminders = patch.reminders;
    if (patch.glassSizeMl !== undefined) dbPatch.glass_size_ml = patch.glassSizeMl;
    if (patch.showGlasses !== undefined) dbPatch.show_glasses = patch.showGlasses;
    if (patch.waterTargetMl !== undefined) dbPatch.water_target_ml = patch.waterTargetMl;
    if (patch.aiSuggestions !== undefined) dbPatch.ai_suggestions = patch.aiSuggestions;
    dbPatch.updated_at = new Date().toISOString();
    await supabase.from("profiles").update(dbPatch).eq("id", state.user.id);
    await refreshData();
  }, [state.user, supabase, refreshData]);

  const addMeal = useCallback(async (m: Omit<Meal, "id">): Promise<Meal> => {
    if (!state.user) throw new Error("Not authenticated");
    const { data: mealRow } = await supabase.from("meals").insert({
      user_id: state.user.id,
      name: m.name,
      logged_at: m.loggedAt,
      total_calories: m.totals.calories,
      total_protein: m.totals.protein,
      total_carbs: m.totals.carbs,
      total_fat: m.totals.fat,
      total_fibre: m.totals.fibre,
      note: m.note ?? null,
      is_template: m.isTemplate ?? false,
    }).select().single();

    if (!mealRow) throw new Error("Failed to insert meal");

    if (m.ingredients.length > 0) {
      await supabase.from("ingredients").insert(
        m.ingredients.map((i) => ({
          meal_id: mealRow.id,
          name: i.name,
          quantity: i.quantity,
          unit: i.unit,
          preparation: i.preparation,
          is_supplement: i.isSupplement,
          confidence: i.confidence,
          calories: i.calories, protein: i.protein, carbs: i.carbs, fat: i.fat,
          fibre: i.fibre, sugar: i.sugar, sat_fat: i.satFat, sodium: i.sodium,
          potassium: i.potassium, calcium: i.calcium, iron: i.iron,
          vitamin_c: i.vitaminC, vitamin_d: i.vitaminD, b12: i.b12,
          magnesium: i.magnesium, zinc: i.zinc, folate: i.folate, omega3: i.omega3,
        }))
      );
    }
    await refreshData();
    return { ...m, id: mealRow.id };
  }, [state.user, supabase, refreshData]);

  const updateMeal = useCallback(async (id: string, patch: Partial<Meal>) => {
    const updates: Record<string, unknown> = {};
    if (patch.name !== undefined) updates.name = patch.name;
    if (patch.note !== undefined) updates.note = patch.note;
    if (patch.totals) {
      updates.total_calories = patch.totals.calories;
      updates.total_protein = patch.totals.protein;
      updates.total_carbs = patch.totals.carbs;
      updates.total_fat = patch.totals.fat;
      updates.total_fibre = patch.totals.fibre;
    }
    if (Object.keys(updates).length > 0) {
      await supabase.from("meals").update(updates).eq("id", id);
    }
    if (patch.ingredients) {
      await supabase.from("ingredients").delete().eq("meal_id", id);
      if (patch.ingredients.length > 0) {
        await supabase.from("ingredients").insert(
          patch.ingredients.map((i) => ({
            meal_id: id,
            name: i.name, quantity: i.quantity, unit: i.unit,
            preparation: i.preparation, is_supplement: i.isSupplement,
            confidence: i.confidence, calories: i.calories, protein: i.protein,
            carbs: i.carbs, fat: i.fat, fibre: i.fibre, sugar: i.sugar,
            sat_fat: i.satFat, sodium: i.sodium, potassium: i.potassium,
            calcium: i.calcium, iron: i.iron, vitamin_c: i.vitaminC,
            vitamin_d: i.vitaminD, b12: i.b12, magnesium: i.magnesium,
            zinc: i.zinc, folate: i.folate, omega3: i.omega3,
          }))
        );
      }
    }
    await refreshData();
  }, [supabase, refreshData]);

  const deleteMeal = useCallback(async (id: string) => {
    await supabase.from("meals").delete().eq("id", id);
    await refreshData();
  }, [supabase, refreshData]);

  const addWater = useCallback(async (ml: number) => {
    if (!state.user || !state.profile) return;
    const day = dayKey(new Date(), state.profile.dayStartHour);
    const current = state.water[day] ?? 0;
    const newAmount = Math.max(0, current + ml);
    await supabase.from("water_logs").upsert({
      user_id: state.user.id, date: day, amount_ml: newAmount,
    }, { onConflict: "user_id,date" });
    setState((s) => ({ ...s, water: { ...s.water, [day]: newAmount } }));
  }, [state.user, state.profile, state.water, supabase]);

  const setWater = useCallback(async (day: string, ml: number) => {
    if (!state.user) return;
    await supabase.from("water_logs").upsert({
      user_id: state.user.id, date: day, amount_ml: Math.max(0, ml),
    }, { onConflict: "user_id,date" });
    setState((s) => ({ ...s, water: { ...s.water, [day]: Math.max(0, ml) } }));
  }, [state.user, supabase]);

  const addWeight = useCallback(async (kg: number, note?: string) => {
    if (!state.user) return;
    const today = dayKey(new Date(), state.profile?.dayStartHour ?? 4);
    await supabase.from("weights").upsert({
      user_id: state.user.id, date: today, weight_kg: kg, note: note ?? null,
    }, { onConflict: "user_id,date" });
    await refreshData();
  }, [state.user, state.profile, supabase, refreshData]);

  const saveTemplate = useCallback(async (m: Meal) => {
    if (!state.user) return;
    await addMeal({ ...m, isTemplate: true, loggedAt: new Date().toISOString() });
  }, [state.user, addMeal]);

  const logFromTemplate = useCallback(async (t: Meal): Promise<Meal> => {
    return addMeal({
      name: t.name,
      loggedAt: new Date().toISOString(),
      ingredients: t.ingredients,
      totals: t.totals,
    });
  }, [addMeal]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setState({ ready: true, user: null, profile: null, goals: null, meals: [], water: {}, weights: [], templates: [] });
    window.location.href = "/login";
  }, [supabase]);

  const today = useMemo(() => dayKey(new Date(), state.profile?.dayStartHour ?? 4), [state.profile]);

  const todaysMeals = useMemo(() => {
    return state.meals.filter((m) => dayKey(new Date(m.loggedAt), state.profile?.dayStartHour ?? 4) === today);
  }, [state.meals, state.profile, today]);

  const todaysTotals = useMemo(() => {
    const base = { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 };
    const micros: Record<MicroKey, number> = {
      iron: 0, calcium: 0, vitaminD: 0, b12: 0, zinc: 0,
      magnesium: 0, potassium: 0, folate: 0, vitaminC: 0, omega3: 0,
    };
    for (const m of todaysMeals) {
      base.calories += m.totals.calories;
      base.protein += m.totals.protein;
      base.carbs += m.totals.carbs;
      base.fat += m.totals.fat;
      base.fibre += m.totals.fibre;
      for (const ing of m.ingredients) {
        micros.iron += ing.iron;
        micros.calcium += ing.calcium;
        micros.vitaminD += ing.vitaminD;
        micros.b12 += ing.b12;
        micros.zinc += ing.zinc;
        micros.magnesium += ing.magnesium;
        micros.potassium += ing.potassium;
        micros.folate += ing.folate;
        micros.vitaminC += ing.vitaminC;
        micros.omega3 += ing.omega3;
      }
    }
    return { ...base, micros };
  }, [todaysMeals]);

  const todaysWater = state.water[today] ?? 0;

  const effectiveCalories = useMemo(() => {
    if (!state.profile?.customCaloriePlan || !state.goals) return state.goals?.calories ?? 2100;
    const plan = state.profile.customCaloriePlan;
    const now = Date.now();
    if (now >= plan.endTs) return plan.endCal;
    if (now <= plan.startTs) return plan.startCal;
    const progress = (now - plan.startTs) / (plan.endTs - plan.startTs);
    return Math.round(plan.startCal + (plan.endCal - plan.startCal) * progress);
  }, [state.profile, state.goals]);

  const ctx: NutriCtx = {
    ...state,
    finishOnboarding, updateProfile, addMeal, updateMeal, deleteMeal,
    addWater, setWater, addWeight, saveTemplate, logFromTemplate,
    signOut, todaysMeals, todaysTotals, todaysWater, today, effectiveCalories, refreshData,
  };

  return <NutriContext.Provider value={ctx}>{children}</NutriContext.Provider>;
}

// === Mappers: Supabase row → app type ===

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapProfile(row: any): Profile {
  return {
    id: row.id,
    name: row.name ?? "",
    sex: row.sex ?? "male",
    age: row.age ?? 25,
    heightCm: Number(row.height_cm ?? 170),
    weightKg: Number(row.weight_kg ?? 70),
    activity: row.activity ?? "moderate",
    goal: row.goal ?? "maintain",
    deltaKcal: row.delta_kcal ?? 400,
    proteinPerKg: Number(row.protein_per_kg ?? 1.6),
    fatPercent: Number(row.fat_percent ?? 25),
    dayStartHour: row.day_start_hour ?? 4,
    targetWeightKg: row.target_weight_kg ? Number(row.target_weight_kg) : null,
    lengthUnit: row.length_unit ?? "cm",
    weightUnit: row.weight_unit ?? "kg",
    inputLanguage: row.input_language ?? "auto",
    pinnedMicros: row.pinned_micros ?? ["iron", "calcium", "vitaminD", "b12", "omega3"],
    microTargets: row.micro_targets ?? {},
    customCaloriePlan: row.custom_calorie_plan ?? null,
    reminders: row.reminders ?? defaultReminders(),
    glassSizeMl: row.glass_size_ml ?? 250,
    showGlasses: row.show_glasses ?? true,
    waterTargetMl: row.water_target_ml ?? null,
    aiSuggestions: row.ai_suggestions ?? true,
    onboarded: row.onboarded ?? false,
  };
}

function mapMeal(row: any): Meal {
  return {
    id: row.id,
    name: row.name,
    loggedAt: row.logged_at,
    ingredients: (row.ingredients ?? []).map(mapIngredient),
    totals: {
      calories: Number(row.total_calories ?? 0),
      protein: Number(row.total_protein ?? 0),
      carbs: Number(row.total_carbs ?? 0),
      fat: Number(row.total_fat ?? 0),
      fibre: Number(row.total_fibre ?? 0),
    },
    note: row.note ?? undefined,
    isTemplate: row.is_template ?? false,
  };
}

function mapIngredient(row: any): Ingredient {
  return {
    id: row.id,
    name: row.name,
    quantity: Number(row.quantity),
    unit: row.unit,
    preparation: row.preparation ?? null,
    isSupplement: row.is_supplement ?? false,
    confidence: row.confidence ?? "high",
    calories: Number(row.calories ?? 0),
    protein: Number(row.protein ?? 0),
    carbs: Number(row.carbs ?? 0),
    fat: Number(row.fat ?? 0),
    fibre: Number(row.fibre ?? 0),
    sugar: Number(row.sugar ?? 0),
    satFat: Number(row.sat_fat ?? 0),
    sodium: Number(row.sodium ?? 0),
    potassium: Number(row.potassium ?? 0),
    calcium: Number(row.calcium ?? 0),
    iron: Number(row.iron ?? 0),
    vitaminC: Number(row.vitamin_c ?? 0),
    vitaminD: Number(row.vitamin_d ?? 0),
    b12: Number(row.b12 ?? 0),
    magnesium: Number(row.magnesium ?? 0),
    zinc: Number(row.zinc ?? 0),
    folate: Number(row.folate ?? 0),
    omega3: Number(row.omega3 ?? 0),
  };
}

function mapWeight(row: any): WeightEntry {
  return {
    id: row.id,
    date: row.date,
    weightKg: Number(row.weight_kg),
    loggedAt: row.logged_at,
    note: row.note ?? undefined,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */
