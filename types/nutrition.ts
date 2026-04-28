// Types ported from the original NutriVoice Expo app

export type Sex = "male" | "female";
export type Activity = "sedentary" | "light" | "moderate" | "active" | "athlete";
export type Goal = "lose" | "maintain" | "gain";

export type MicroKey =
  | "iron"
  | "calcium"
  | "vitaminD"
  | "b12"
  | "zinc"
  | "magnesium"
  | "potassium"
  | "folate"
  | "vitaminC"
  | "omega3";

export type CustomCaloriePlan = {
  startCal: number;
  endCal: number;
  startTs: number;
  endTs: number;
} | null;

export type ReminderPrefs = {
  midDay: boolean;
  endOfWindow: boolean;
  endOfDay: boolean;
  quietStartHour: number | null;
  quietEndHour: number | null;
};

export type Profile = {
  id: string;
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goal: Goal;
  deltaKcal: number;
  proteinPerKg: number;
  fatPercent: number;
  dayStartHour: number;
  targetWeightKg: number | null;
  lengthUnit: "cm" | "ftIn";
  weightUnit: "kg" | "lbs";
  inputLanguage: string;
  pinnedMicros: MicroKey[];
  microTargets: Partial<Record<MicroKey, number>>;
  customCaloriePlan: CustomCaloriePlan;
  reminders: ReminderPrefs;
  glassSizeMl: number;
  showGlasses: boolean;
  waterTargetMl: number | null;
  aiSuggestions: boolean;
  onboarded: boolean;
};

export type Goals = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  water: number;
};

export type Ingredient = {
  id?: string;
  name: string;
  quantity: number;
  unit: string;
  preparation: string | null;
  isSupplement: boolean;
  confidence: "high" | "medium" | "low";
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  sugar: number;
  satFat: number;
  sodium: number;
  potassium: number;
  calcium: number;
  iron: number;
  vitaminC: number;
  vitaminD: number;
  b12: number;
  magnesium: number;
  zinc: number;
  folate: number;
  omega3: number;
};

export type MealTotals = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
};

export type Meal = {
  id: string;
  name: string;
  loggedAt: string; // ISO timestamp
  ingredients: Ingredient[];
  totals: MealTotals;
  note?: string;
  isTemplate?: boolean;
};

export type WeightEntry = {
  id: string;
  date: string;
  weightKg: number;
  loggedAt: string;
  note?: string;
};

export type AnalysisResult = {
  mealName: string;
  ingredients: Ingredient[];
  totals: MealTotals;
  needsClarification: boolean;
  clarification: { question: string; options: string[] } | null;
};

export const RDV: Record<MicroKey, { value: number; unit: string; label: string }> = {
  iron: { value: 18, unit: "mg", label: "Iron" },
  calcium: { value: 1000, unit: "mg", label: "Calcium" },
  vitaminD: { value: 20, unit: "mcg", label: "Vitamin D" },
  b12: { value: 2.4, unit: "mcg", label: "B12" },
  zinc: { value: 11, unit: "mg", label: "Zinc" },
  magnesium: { value: 400, unit: "mg", label: "Magnesium" },
  potassium: { value: 3500, unit: "mg", label: "Potassium" },
  folate: { value: 400, unit: "mcg", label: "Folate" },
  vitaminC: { value: 90, unit: "mg", label: "Vitamin C" },
  omega3: { value: 1.6, unit: "g", label: "Omega-3" },
};

export function defaultReminders(): ReminderPrefs {
  return {
    midDay: true,
    endOfWindow: true,
    endOfDay: true,
    quietStartHour: null,
    quietEndHour: null,
  };
}
