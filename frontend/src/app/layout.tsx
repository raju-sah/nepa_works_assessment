import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { GlobalErrorBoundary } from "@/components/GlobalErrorBoundary";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "Real-Time Event Dashboard & Observability Engine",
  description:
    "Production-grade live activity feed, telemetry metrics, and analytics engine built with FastAPI, PostgreSQL, and Next.js.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-slate-950 text-slate-100 min-h-screen antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
        <GlobalErrorBoundary>
          <Providers>{children}</Providers>
        </GlobalErrorBoundary>
        <Toaster 
          position="bottom-right" 
          toastOptions={{
            style: {
              background: '#0f172a',
              color: '#f8fafc',
              border: '1px solid #1e293b',
            },
          }} 
        />
      </body>
    </html>
  );
}
