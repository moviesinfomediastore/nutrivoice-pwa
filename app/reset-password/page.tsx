"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { ArrowLeft, Mail, CheckCircle } from "lucide-react";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback`,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      setSent(true);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center px-5">
      <div className="w-full max-w-[400px]">
        {/* Back link */}
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-[#5A5A5A] text-sm mb-8 hover:text-[#9A9A9A] transition-colors"
        >
          <ArrowLeft size={16} />
          Back to login
        </Link>

        {/* Logo */}
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-[#39FF14]/10 border border-[#39FF14]/30 flex items-center justify-center mx-auto mb-4">
            <Mail size={28} className="text-[#39FF14]" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Reset Password
          </h1>
          <p className="text-[#5A5A5A] text-sm mt-2">
            Enter your email and we&apos;ll send you a reset link
          </p>
        </div>

        {sent ? (
          /* Success state */
          <div className="bg-[#39FF14]/10 border border-[#39FF14]/30 rounded-2xl p-6 text-center">
            <CheckCircle size={40} className="text-[#39FF14] mx-auto mb-4" />
            <h2 className="text-lg font-bold text-white mb-2">Check your email</h2>
            <p className="text-[#9A9A9A] text-sm mb-6">
              We&apos;ve sent a password reset link to{" "}
              <span className="text-white font-medium">{email}</span>. Click
              the link in the email to reset your password.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-[#39FF14] font-semibold text-sm hover:underline"
            >
              <ArrowLeft size={14} />
              Return to login
            </Link>
          </div>
        ) : (
          /* Reset form */
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-[#9A9A9A] text-xs font-semibold uppercase tracking-wider mb-2">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full h-[48px] rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] text-white px-4 text-sm placeholder:text-[#5A5A5A] focus:outline-none focus:border-[#39FF14]/50 transition-colors"
              />
            </div>

            {error && (
              <div className="bg-[#FF4444]/10 border border-[#FF4444]/30 rounded-xl px-4 py-3">
                <p className="text-[#FF4444] text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !email}
              className="w-full h-[52px] rounded-2xl bg-[#39FF14] text-black font-bold text-sm tracking-wide hover:bg-[#39FF14]/90 transition-colors disabled:opacity-50"
            >
              {loading ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
