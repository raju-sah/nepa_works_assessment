"use client";

import React from "react";
import { ErrorBoundary, FallbackProps } from "react-error-boundary";
import { MdErrorOutline, MdRefresh } from "react-icons/md";
import { Button } from "./ui/Button";

function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4">
      <div className="bg-slate-900 border border-red-900/50 rounded-xl p-8 max-w-md w-full shadow-2xl flex flex-col items-center text-center space-y-4">
        <div className="p-3 bg-red-950/50 rounded-full text-red-500">
          <MdErrorOutline className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-slate-100">Something went wrong</h2>
          <p className="text-sm text-slate-400">
            An unexpected error occurred in the application dashboard.
          </p>
        </div>
        
        <div className="w-full bg-slate-950 rounded border border-slate-800 p-3 overflow-auto max-h-32 text-left">
          <code className="text-xs text-red-400 font-mono break-words">
            {error instanceof Error ? error.message : String(error)}
          </code>
        </div>

        <Button 
          onClick={resetErrorBoundary}
          className="w-full bg-red-600 hover:bg-red-700 text-white"
        >
          <MdRefresh className="w-4 h-4 mr-2" />
          Try Again
        </Button>
      </div>
    </div>
  );
}

export function GlobalErrorBoundary({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      {children}
    </ErrorBoundary>
  );
}
