import type { Ingredient } from "@/types/nutrition";

export type SupplementPreset = {
  id: string;
  name: string;
  defaultAmount: number;
  unit: string;
  category: "protein" | "vitamin" | "mineral" | "performance" | "wellness";
  ingredient: Omit<Ingredient, "name" | "quantity" | "unit" | "id">;
};

const blank: Omit<Ingredient, "name" | "quantity" | "unit" | "id"> = {
  preparation: null,
  isSupplement: true,
  confidence: "high",
  calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0, sugar: 0,
  satFat: 0, sodium: 0, potassium: 0, calcium: 0, iron: 0,
  vitaminC: 0, vitaminD: 0, b12: 0, magnesium: 0, zinc: 0, folate: 0, omega3: 0,
};

export const SUPPLEMENTS: SupplementPreset[] = [
  { id: "whey", name: "Whey Protein", defaultAmount: 30, unit: "g", category: "protein", ingredient: { ...blank, calories: 120, protein: 24, carbs: 3, fat: 1.5, calcium: 130 } },
  { id: "casein", name: "Casein Protein", defaultAmount: 30, unit: "g", category: "protein", ingredient: { ...blank, calories: 110, protein: 24, carbs: 2, fat: 0.5, calcium: 500 } },
  { id: "bcaa", name: "BCAA", defaultAmount: 7, unit: "g", category: "protein", ingredient: { ...blank, calories: 25, protein: 5 } },
  { id: "creatine", name: "Creatine Monohydrate", defaultAmount: 5, unit: "g", category: "performance", ingredient: { ...blank } },
  { id: "omega3", name: "Omega-3 Fish Oil", defaultAmount: 1, unit: "softgel", category: "vitamin", ingredient: { ...blank, calories: 10, fat: 1, omega3: 0.6 } },
  { id: "vitd", name: "Vitamin D3", defaultAmount: 1, unit: "capsule", category: "vitamin", ingredient: { ...blank, vitaminD: 25 } },
  { id: "b12", name: "Vitamin B12", defaultAmount: 1, unit: "tablet", category: "vitamin", ingredient: { ...blank, b12: 500 } },
  { id: "vitc", name: "Vitamin C", defaultAmount: 1, unit: "tablet", category: "vitamin", ingredient: { ...blank, vitaminC: 1000 } },
  { id: "multi", name: "Multivitamin", defaultAmount: 1, unit: "tablet", category: "vitamin", ingredient: { ...blank, iron: 18, calcium: 200, vitaminD: 20, vitaminC: 90, b12: 6, zinc: 11, magnesium: 100, folate: 400 } },
  { id: "zinc", name: "Zinc", defaultAmount: 1, unit: "tablet", category: "mineral", ingredient: { ...blank, zinc: 25 } },
  { id: "mag", name: "Magnesium", defaultAmount: 1, unit: "tablet", category: "mineral", ingredient: { ...blank, magnesium: 200 } },
  { id: "iron", name: "Iron", defaultAmount: 1, unit: "tablet", category: "mineral", ingredient: { ...blank, iron: 18 } },
  { id: "calcium", name: "Calcium", defaultAmount: 1, unit: "tablet", category: "mineral", ingredient: { ...blank, calcium: 600 } },
  { id: "folate", name: "Folate", defaultAmount: 1, unit: "tablet", category: "vitamin", ingredient: { ...blank, folate: 400 } },
  { id: "biotin", name: "Biotin", defaultAmount: 1, unit: "tablet", category: "vitamin", ingredient: { ...blank } },
  { id: "glutamine", name: "Glutamine", defaultAmount: 5, unit: "g", category: "performance", ingredient: { ...blank, calories: 20, protein: 5 } },
  { id: "preworkout", name: "Pre-Workout", defaultAmount: 1, unit: "scoop", category: "performance", ingredient: { ...blank, calories: 10, carbs: 2 } },
  { id: "cla", name: "CLA", defaultAmount: 1, unit: "softgel", category: "performance", ingredient: { ...blank, calories: 9, fat: 1 } },
  { id: "ashwa", name: "Ashwagandha", defaultAmount: 1, unit: "capsule", category: "wellness", ingredient: { ...blank } },
  { id: "melatonin", name: "Melatonin", defaultAmount: 1, unit: "tablet", category: "wellness", ingredient: { ...blank } },
  { id: "electrolytes", name: "Electrolytes", defaultAmount: 1, unit: "scoop", category: "performance", ingredient: { ...blank, sodium: 500, potassium: 200, magnesium: 60 } },
  { id: "collagen", name: "Collagen Peptides", defaultAmount: 10, unit: "g", category: "wellness", ingredient: { ...blank, calories: 35, protein: 9 } },
  { id: "probiotic", name: "Probiotics", defaultAmount: 1, unit: "capsule", category: "wellness", ingredient: { ...blank } },
  { id: "fiber", name: "Fibre Supplement", defaultAmount: 5, unit: "g", category: "wellness", ingredient: { ...blank, calories: 20, fibre: 5 } },
  { id: "greens", name: "Greens Powder", defaultAmount: 1, unit: "scoop", category: "wellness", ingredient: { ...blank, calories: 30, fibre: 2, vitaminC: 60, iron: 4 } },
];
