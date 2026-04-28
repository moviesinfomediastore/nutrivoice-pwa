import type { Meal, WeightEntry } from "@/types/nutrition";

function escape(v: string | number | null | undefined): string {
  if (v == null) return "";
  const s = String(v);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function mealsToCsv(meals: Meal[]): string {
  const header = [
    "date", "time", "meal", "ingredient", "quantity", "unit", "supplement",
    "calories", "protein_g", "carbs_g", "fat_g", "fibre_g", "sugar_g",
    "sodium_mg", "iron_mg", "calcium_mg", "note",
  ].join(",");
  const rows: string[] = [];
  for (const m of meals) {
    const d = new Date(m.loggedAt);
    const date = d.toISOString().slice(0, 10);
    const time = d.toTimeString().slice(0, 5);
    if (m.ingredients.length === 0) {
      rows.push(
        [date, time, m.name, "", "", "", "",
          Math.round(m.totals.calories), Math.round(m.totals.protein),
          Math.round(m.totals.carbs), Math.round(m.totals.fat),
          Math.round(m.totals.fibre), "", "", "", "", m.note ?? ""]
          .map(escape).join(",")
      );
      continue;
    }
    for (const i of m.ingredients) {
      rows.push(
        [date, time, m.name, i.name, i.quantity, i.unit,
          i.isSupplement ? "yes" : "", Math.round(i.calories),
          Math.round(i.protein), Math.round(i.carbs), Math.round(i.fat),
          Math.round(i.fibre), Math.round(i.sugar), Math.round(i.sodium),
          i.iron.toFixed(1), Math.round(i.calcium), m.note ?? ""]
          .map(escape).join(",")
      );
    }
  }
  return [header, ...rows].join("\n");
}

export function weightsToCsv(entries: WeightEntry[]): string {
  const header = "date,weight_kg,note";
  const rows = entries.map((w) => [w.date, w.weightKg, w.note ?? ""].map(escape).join(","));
  return [header, ...rows].join("\n");
}
