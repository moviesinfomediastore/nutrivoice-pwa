// Ported verbatim from the original NutriVoice app

export type Sex = "male" | "female";
export type Activity = "sedentary" | "light" | "moderate" | "active" | "athlete";
export type Goal = "lose" | "maintain" | "gain";

export function bmrMifflin(opts: {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  age: number;
}): number {
  const base = 10 * opts.weightKg + 6.25 * opts.heightCm - 5 * opts.age;
  return opts.sex === "male" ? base + 5 : base - 161;
}

const ACTIVITY: Record<Activity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  athlete: 1.9,
};

export function tdee(bmr: number, activity: Activity): number {
  return Math.round(bmr * ACTIVITY[activity]);
}

export function targetCalories(maintenance: number, goal: Goal, deltaKcal = 400): number {
  if (goal === "maintain") return maintenance;
  if (goal === "lose") return Math.max(1200, Math.round(maintenance - deltaKcal));
  return Math.round(maintenance + deltaKcal);
}

export function cmToFtIn(cm: number): { ft: number; inch: number } {
  const totalInches = cm / 2.54;
  const ft = Math.floor(totalInches / 12);
  const inch = Math.round(totalInches - ft * 12);
  return { ft, inch };
}

export function ftInToCm(ft: number, inch: number): number {
  return Math.round((ft * 12 + inch) * 2.54);
}

export function kgToLbs(kg: number): number {
  return Math.round(kg * 2.20462 * 10) / 10;
}

export function lbsToKg(lbs: number): number {
  return Math.round((lbs / 2.20462) * 10) / 10;
}

export function macros(opts: {
  calories: number;
  weightKg: number;
  proteinPerKg: number;
  fatPercent: number;
}): { protein: number; carbs: number; fat: number } {
  const protein = Math.round(opts.weightKg * opts.proteinPerKg);
  const fat = Math.round((opts.calories * (opts.fatPercent / 100)) / 9);
  const carbsCal = opts.calories - protein * 4 - fat * 9;
  const carbs = Math.max(0, Math.round(carbsCal / 4));
  return { protein, carbs, fat };
}

export function dayKey(date: Date, dayStartHour = 4): string {
  const d = new Date(date);
  if (d.getHours() < dayStartHour) d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fmtTime(ts: string | number): string {
  const d = new Date(ts);
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, "0");
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${m} ${ampm}`;
}

export function computeGoals(p: {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  age: number;
  activity: Activity;
  goal: Goal;
  deltaKcal: number;
  proteinPerKg: number;
  fatPercent: number;
}) {
  const bmr = bmrMifflin({
    sex: p.sex,
    weightKg: p.weightKg,
    heightCm: p.heightCm,
    age: p.age,
  });
  const maintenance = tdee(bmr, p.activity);
  const cal = targetCalories(maintenance, p.goal, p.deltaKcal);
  const m = macros({
    calories: cal,
    weightKg: p.weightKg,
    proteinPerKg: p.proteinPerKg,
    fatPercent: p.fatPercent,
  });
  const water = Math.round(p.weightKg * 35);
  return { calories: cal, protein: m.protein, carbs: m.carbs, fat: m.fat, water };
}
