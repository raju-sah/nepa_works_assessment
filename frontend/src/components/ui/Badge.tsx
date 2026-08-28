import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "success" | "warning" | "danger" | "purple" | "cyan" | "outline";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const variants = {
    default: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    success: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    warning: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    danger: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    purple: "bg-purple-500/15 text-purple-400 border-purple-500/30",
    cyan: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
    outline: "border-slate-700 text-slate-300 bg-slate-800/40",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide uppercase font-mono",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}

export function getEventTypeBadgeVariant(eventType: string): "default" | "success" | "warning" | "danger" | "purple" | "cyan" {
  switch (eventType.toLowerCase()) {
    case "user_login":
    case "login":
      return "cyan";
    case "purchase":
    case "payment":
    case "checkout":
      return "success";
    case "page_view":
    case "view":
      return "default";
    case "item_click":
    case "click":
      return "purple";
    case "error":
    case "exception":
      return "danger";
    default:
      return "warning";
  }
}
