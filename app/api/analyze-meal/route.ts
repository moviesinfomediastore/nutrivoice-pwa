import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are NutriVoice, a precise nutrition analysis assistant.

A user has just described what they ate (via voice in any language, or via text).
Analyse their meal and return STRICT JSON matching this schema:

{
  "mealName": string,
  "ingredients": [
    {
      "name": string,
      "quantity": number,
      "unit": string,
      "preparation": string | null,
      "isSupplement": boolean,
      "confidence": "high" | "medium" | "low",
      "calories": number,
      "protein": number,
      "carbs": number,
      "fat": number,
      "fibre": number,
      "sugar": number,
      "satFat": number,
      "sodium": number,
      "potassium": number,
      "calcium": number,
      "iron": number,
      "vitaminC": number,
      "vitaminD": number,
      "b12": number,
      "magnesium": number,
      "zinc": number,
      "folate": number,
      "omega3": number
    }
  ],
  "totals": {
    "calories": number,
    "protein": number,
    "carbs": number,
    "fat": number,
    "fibre": number
  },
  "needsClarification": boolean,
  "clarification": {
    "question": string,
    "options": string[]
  } | null
}

Rules:
- ALWAYS respond in valid JSON only, no prose.
- All food names and units in English regardless of input language.
- Estimate sensible standard serving sizes if user is vague; flag confidence "low".
- Never invent precise micronutrient numbers without basis — use 0 if unknown.
- "totals" must be the sum of ingredients' macros.
- Limit to ONE clarification question at most. Skip clarification for trivial ambiguity.
- Identify supplements (whey, creatine, omega-3, multivitamin, BCAA, etc.) and set isSupplement true.`;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your-gemini-api-key-here") {
      return NextResponse.json(
        { error: "GEMINI_API_KEY not configured" },
        { status: 500 }
      );
    }

    const { text, audioBase64, mimeType } = await req.json();

    if (!audioBase64 && !text) {
      return NextResponse.json(
        { error: "Provide audioBase64 or text" },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const parts: Array<Record<string, unknown>> = [{ text: SYSTEM_PROMPT }];

    if (audioBase64) {
      parts.push({
        inlineData: {
          mimeType: mimeType || "audio/webm",
          data: audioBase64,
        },
      });
      parts.push({ text: "Analyse the audio above and return only the JSON." });
    } else {
      parts.push({
        text: `User said: "${text}"\n\nReturn only the JSON.`,
      });
    }

    const fallbackModels = [
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-3.1-flash-lite-preview"
    ];

    let raw = "{}";
    let lastError: unknown;

    for (const model of fallbackModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [{ role: "user", parts }],
          config: {
            responseMimeType: "application/json",
            maxOutputTokens: 8192,
          },
        });
        raw = response.text ?? "{}";
        break; // Success, exit fallback loop
      } catch (err: unknown) {
        console.warn(`Model ${model} failed, trying next fallback...`, err instanceof Error ? err.message : String(err));
        lastError = err;
      }
    }

    if (raw === "{}" && lastError) {
      throw lastError; // If all models fail, let the main catch block handle it
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const m = raw.match(/\{[\s\S]*\}/);
      parsed = m ? JSON.parse(m[0]) : { error: "parse_error", raw };
    }
    return NextResponse.json(parsed);
  } catch (err) {
    console.error("analyze-meal failed:", err);
    return NextResponse.json({ error: "analysis_failed" }, { status: 500 });
  }
}
