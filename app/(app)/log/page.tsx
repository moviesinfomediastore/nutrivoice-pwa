"use client";

import { useNutri } from "@/contexts/NutriProvider";
import { analyzeMeal } from "@/lib/api";
import type { AnalysisResult, Meal } from "@/types/nutrition";
import { Mic, Square, X, Edit3, Zap, ArrowRight, HelpCircle, Loader2, Bookmark, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

type Mode = "idle" | "recording" | "thinking" | "text" | "clarify";

export default function LogPage() {
  const router = useRouter();
  const { addMeal, templates, meals, logFromTemplate } = useNutri();
  const [mode, setMode] = useState<Mode>("idle");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ result: AnalysisResult; original: string } | null>(null);
  const [seconds, setSeconds] = useState(0);
  const startedAt = useRef(0);
  const webChunks = useRef<Blob[]>([]);
  const webRecorder = useRef<MediaRecorder | null>(null);
  const webStream = useRef<MediaStream | null>(null);

  // Recent meals: up to 8 unique by name
  const recentMeals = useMemo(() => {
    const seen = new Set<string>();
    const result: Meal[] = [];
    for (const m of meals) {
      const key = m.name.toLowerCase().trim();
      if (!seen.has(key) && !m.isTemplate) {
        seen.add(key);
        result.push(m);
      }
      if (result.length >= 8) break;
    }
    return result;
  }, [meals]);

  useEffect(() => {
    if (mode !== "recording") { setSeconds(0); return; }
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt.current) / 1000)), 200);
    return () => clearInterval(id);
  }, [mode]);

  const cleanup = () => { webStream.current?.getTracks().forEach((t) => t.stop()); webStream.current = null; webRecorder.current = null; webChunks.current = []; };

  const handleResult = async (result: AnalysisResult, original: string) => {
    if (result.needsClarification && result.clarification) { setPending({ result, original }); setMode("clarify"); return; }
    const meal = await addMeal({ name: result.mealName || "Meal", loggedAt: new Date().toISOString(), ingredients: result.ingredients ?? [], totals: result.totals ?? { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 } });
    router.push(`/meal/${meal.id}?fresh=1`);
  };

  const startRecording = async () => {
    setError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) { setMode("text"); setError("Microphone not supported in this browser — type your meal instead."); return; }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      webStream.current = stream;
      const mr = new MediaRecorder(stream);
      webRecorder.current = mr; webChunks.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) webChunks.current.push(e.data); };
      mr.start(); startedAt.current = Date.now(); setMode("recording");
    } catch {
      setMode("text");
      setError("Mic access denied. Type your meal instead.");
    }
  };

  const stopRecording = async () => {
    setMode("thinking");
    try {
      if (!webRecorder.current) return;
      await new Promise<void>((r) => { webRecorder.current!.onstop = () => r(); webRecorder.current!.stop(); });
      const blob = new Blob(webChunks.current, { type: webChunks.current[0]?.type || "audio/webm" });
      const b64 = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onloadend = () => res((r.result as string).split(",")[1] ?? ""); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
      cleanup();
      const result = await analyzeMeal({ audioBase64: b64, mimeType: blob.type || "audio/webm" });
      await handleResult(result, "voice");
    } catch { setError("Analysis failed. Try again or type your meal."); setMode("text"); }
  };

  const submitText = async () => {
    if (!text.trim()) return; setMode("thinking"); setError(null);
    try { const result = await analyzeMeal({ text: text.trim() }); await handleResult(result, text.trim()); }
    catch { setError("Analysis failed. Please try again."); setMode("text"); }
  };

  const answerClarification = async (option: string) => {
    if (!pending) return; setMode("thinking");
    try { const result = await analyzeMeal({ text: `${pending.original === "voice" ? pending.result.mealName : pending.original} (clarified: ${option})` }); setPending(null); await handleResult(result, option); }
    catch { setError("Analysis failed."); setMode("text"); }
  };

  const useAnyway = async () => {
    if (!pending) return; const r = pending.result; setPending(null);
    const meal = await addMeal({ name: r.mealName || "Meal", loggedAt: new Date().toISOString(), ingredients: r.ingredients ?? [], totals: r.totals ?? { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 } });
    router.push(`/meal/${meal.id}?fresh=1`);
  };

  const handleQuickLog = async (m: Meal) => {
    const meal = await logFromTemplate(m);
    router.push(`/meal/${meal.id}?fresh=1`);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] px-5 pt-14">
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => { cleanup(); router.back(); }} className="w-10 h-10 rounded-full bg-[#141414] flex items-center justify-center"><X size={20} /></button>
        <h1 className="text-[16px] font-bold">Log a meal</h1>
        <div className="w-10" />
      </div>

      {mode === "idle" && (
        <>
          {/* Templates strip */}
          {templates.length > 0 && (
            <div className="mb-5">
              <div className="flex items-center gap-2 mb-2.5">
                <Bookmark size={14} className="text-[#39FF14]" />
                <span className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A]">Templates</span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
                {templates.map((t) => (
                  <button key={t.id} onClick={() => handleQuickLog(t)}
                    className="flex-shrink-0 bg-[#141414] border border-[#39FF14]/20 rounded-xl px-4 py-2.5 text-left hover:bg-[#1C1C1C] transition-colors active:scale-95">
                    <p className="font-semibold text-sm truncate max-w-[140px]">{t.name}</p>
                    <p className="text-[11px] text-[#39FF14] mt-0.5">{Math.round(t.totals.calories)} kcal</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Recent meals strip */}
          {recentMeals.length > 0 && (
            <div className="mb-5">
              <div className="flex items-center gap-2 mb-2.5">
                <Clock size={14} className="text-[#00D4FF]" />
                <span className="text-xs font-bold uppercase tracking-[2px] text-[#9A9A9A]">Recent</span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
                {recentMeals.map((m) => (
                  <button key={m.id} onClick={() => handleQuickLog(m)}
                    className="flex-shrink-0 bg-[#141414] border border-[#1F1F1F] rounded-xl px-4 py-2.5 text-left hover:bg-[#1C1C1C] transition-colors active:scale-95">
                    <p className="font-semibold text-sm truncate max-w-[140px]">{m.name}</p>
                    <p className="text-[11px] text-[#5A5A5A] mt-0.5">{Math.round(m.totals.calories)} kcal</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col items-center py-12">
            <div className="relative w-60 h-60 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-[#39FF14]/15 pointer-events-none" />
              <button onClick={startRecording} className="relative z-10 w-40 h-40 rounded-full bg-[#39FF14] flex items-center justify-center shadow-[0_0_60px_rgba(57,255,20,0.4)] active:scale-95 transition-all">
                <Mic size={56} className="text-black" />
              </button>
            </div>
            <p className="text-[22px] font-bold mt-6">Tap and speak</p>
            <p className="text-[#5A5A5A] text-sm mt-2">Any language. Vague or detailed.</p>
          </div>
          <button onClick={() => setMode("text")} className="mx-auto flex items-center gap-2 px-6 py-3.5 rounded-[14px] border border-[#2A2A2A]">
            <Edit3 size={16} /><span className="font-semibold">Type instead</span>
          </button>
        </>
      )}

      {mode === "recording" && (
        <div className="flex flex-col items-center py-16">
          <div className="relative w-60 h-60 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-[#39FF14]/25 animate-pulse-ring pointer-events-none" />
            <button onClick={stopRecording} className="relative z-10 w-40 h-40 rounded-full bg-[#39FF14] flex items-center justify-center shadow-[0_0_60px_rgba(57,255,20,0.4)]">
              <Square size={48} className="text-black" />
            </button>
          </div>
          <p className="text-[22px] font-bold mt-7">Listening… {String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}</p>
          <p className="text-[#5A5A5A] text-sm mt-2">Tap to stop and analyse</p>
        </div>
      )}

      {mode === "thinking" && (
        <div className="flex flex-col items-center py-24">
          <Loader2 size={40} className="text-[#39FF14] animate-spin" />
          <p className="text-[22px] font-bold mt-6">Analysing your meal…</p>
          <p className="text-[#5A5A5A] text-sm mt-2 text-center px-8">Identifying ingredients, portions and macros.</p>
        </div>
      )}

      {mode === "clarify" && pending?.result.clarification && (
        <div className="py-8">
          <div className="bg-[#141414] rounded-[18px] border border-[#FFB020]/30 p-6">
            <div className="flex items-center gap-2 mb-4"><HelpCircle size={16} className="text-[#FFB020]" /><span className="text-[#FFB020] text-[11px] font-bold uppercase tracking-[2px]">Quick check</span></div>
            <p className="text-[18px] font-bold mb-5">{pending.result.clarification.question}</p>
            <div className="space-y-3">
              {pending.result.clarification.options.map((opt) => (
                <button key={opt} onClick={() => answerClarification(opt)} className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl border border-[#39FF14]/30 bg-[#1C1C1C]">
                  <span className="font-semibold">{opt}</span><ArrowRight size={16} className="text-[#39FF14]" />
                </button>
              ))}
            </div>
            <button onClick={useAnyway} className="mx-auto block mt-5 text-[#5A5A5A] text-[13px]">Use estimate as-is →</button>
          </div>
        </div>
      )}

      {mode === "text" && (
        <div className="space-y-4">
          <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. 2 eggs, toast with butter, black coffee"
            className="w-full min-h-[160px] rounded-[18px] bg-[#141414] border border-[#1F1F1F] p-5 text-[16px] placeholder:text-[#5A5A5A] focus:outline-none focus:border-[#39FF14]/50 resize-none" />
          <button onClick={submitText} disabled={!text.trim()}
            className={`w-full h-[56px] rounded-2xl font-bold flex items-center justify-center gap-2 ${text.trim() ? "bg-[#39FF14] text-black" : "bg-[#1C1C1C] text-[#5A5A5A]"}`}>
            <Zap size={18} />ANALYSE
          </button>
          <button onClick={() => { setMode("idle"); setError(null); }} className="mx-auto block text-[#5A5A5A] py-3">← Back to voice</button>
        </div>
      )}

      {error && mode !== "thinking" && <p className="text-[#FF4444] text-center text-[13px] mt-4">{error}</p>}
    </div>
  );
}
