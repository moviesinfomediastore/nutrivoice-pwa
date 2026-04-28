"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center px-5 text-center">
          <div className="w-16 h-16 rounded-full bg-[#FF4444]/10 border border-[#FF4444]/30 flex items-center justify-center mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <h1 className="text-xl font-bold mb-2">Something went wrong</h1>
          <p className="text-[#5A5A5A] text-sm mb-6 max-w-[300px]">
            An unexpected error occurred. Please reload the app to try again.
          </p>
          {this.state.error && (
            <p className="text-[#FF4444] text-xs mb-4 max-w-[300px] break-all">
              {this.state.error.message}
            </p>
          )}
          <button
            onClick={() => window.location.reload()}
            className="px-8 py-3 rounded-2xl bg-[#39FF14] text-black font-bold text-sm"
          >
            Reload App
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
