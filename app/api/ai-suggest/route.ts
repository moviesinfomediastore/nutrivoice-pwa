import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

const SUGGESTION_PROMPT = `You are NutriVoice, a practical nutrition coach.
The user has a remaining daily nutrient gap. Suggest ONE simple, practical food or snack
they could eat to help close their biggest gap. Keep the suggestion short and actionable
(one sentence). Use common, easily available foods.

RULES:
- Return ONLY valid JSON: {"suggestion": "string"}
- Focus on the largest gap (by % of remaining).
- Be practical: suggest foods most people have at home or can easily get.
- Be specific with portion sizes (e.g. "200g Greek yogurt" not just "yogurt").
- If the remaining amounts are very small, suggest something light.`;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your-gemini-api-key-here") {
      return NextResponse.json({ suggestion: null }, { status: 200 });
    }

    const { remaining } = await req.json();
    if (!remaining) {
      return NextResponse.json({ suggestion: null }, { status: 200 });
    }

    const ai = new GoogleGenAI({ apiKey });

    const userMessage = `Remaining for today: ${remaining.calories} kcal, ${remaining.protein}g protein, ${remaining.carbs}g carbs, ${remaining.fat}g fat. Suggest ONE food.`;

    const fallbackModels = [
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-3.1-flash-lite-preview",
    ];

    let suggestion: string | null = null;

    for (const model of fallbackModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [
            {
              role: "user",
              parts: [
                { text: SUGGESTION_PROMPT },
                { text: userMessage },
              ],
            },
          ],
          config: { responseMimeType: "application/json", maxOutputTokens: 256 },
        });

        const raw = response.text ?? "{}";
        const parsed = JSON.parse(raw);
        suggestion = parsed.suggestion ?? null;
        break;
      } catch (err: unknown) {
        console.warn(`AI suggest: ${model} failed`, err instanceof Error ? err.message : String(err));
      }
    }

    return NextResponse.json({ suggestion });
  } catch (err) {
    console.error("ai-suggest failed:", err);
    return NextResponse.json({ suggestion: null }, { status: 200 });
  }
}
