import type { Ingredient, MealTotals } from "@/types/nutrition";

/**
 * Scale an ingredient's macros proportionally when the quantity changes.
 */
export function scaleIngredient(
  i: Ingredient,
  ratio: number,
  newQty: number
): Ingredient {
  return {
    ...i,
    quantity: Math.round(newQty * 10) / 10,
    calories: i.calories * ratio,
    protein: i.protein * ratio,
    carbs: i.carbs * ratio,
    fat: i.fat * ratio,
    fibre: i.fibre * ratio,
    sugar: i.sugar * ratio,
    satFat: i.satFat * ratio,
    sodium: i.sodium * ratio,
    potassium: i.potassium * ratio,
    calcium: i.calcium * ratio,
    iron: i.iron * ratio,
    vitaminC: i.vitaminC * ratio,
    vitaminD: i.vitaminD * ratio,
    b12: i.b12 * ratio,
    magnesium: i.magnesium * ratio,
    zinc: i.zinc * ratio,
    folate: i.folate * ratio,
    omega3: i.omega3 * ratio,
  };
}

/**
 * Sum all ingredient macros into a MealTotals object.
 */
export function sumTotals(ings: Ingredient[]): MealTotals {
  return ings.reduce(
    (a, i) => ({
      calories: a.calories + i.calories,
      protein: a.protein + i.protein,
      carbs: a.carbs + i.carbs,
      fat: a.fat + i.fat,
      fibre: a.fibre + i.fibre,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 }
  );
}
