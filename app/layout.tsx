import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { NutriProvider } from "@/contexts/NutriProvider";
import { ServiceWorkerRegistration } from "@/components/ServiceWorker";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "NutriVoice — Voice-Driven Nutrition Tracking",
  description: "Track your meals with your voice. Log food, monitor macros, and reach your nutrition goals with AI-powered analysis.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "NutriVoice",
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
      </head>
      <body className="bg-[#0A0A0A] text-white antialiased font-sans overflow-x-hidden" suppressHydrationWarning>
        <NutriProvider>
          <ErrorBoundary>
            <ServiceWorkerRegistration />
            {children}
          </ErrorBoundary>
        </NutriProvider>
      </body>
    </html>
  );
}
