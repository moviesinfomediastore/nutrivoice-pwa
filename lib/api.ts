"use client";

import { AnalysisResult } from "@/types/nutrition";

export async function analyzeMeal(input: {
  text?: string;
  audioBase64?: string;
  mimeType?: string;
}): Promise<AnalysisResult> {
  const res = await fetch("/api/analyze-meal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new Error(`Analysis failed: ${res.status}`);
  }
  return (await res.json()) as AnalysisResult;
}
