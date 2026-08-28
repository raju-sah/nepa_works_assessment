import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, parseISO } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format ISO UTC timestamp to user's local relative time (e.g. "2 seconds ago")
 */
export function formatRelativeTime(isoString: string): string {
  try {
    const date = typeof isoString === "string" ? parseISO(isoString) : new Date(isoString);
    return formatDistanceToNow(date, { addSuffix: true });
  } catch (error) {
    return isoString;
  }
}

/**
 * Format ISO UTC timestamp to full local localized string for tooltips
 */
export function formatFullDateTime(isoString: string): string {
  try {
    const date = typeof isoString === "string" ? parseISO(isoString) : new Date(isoString);
    return format(date, "PPpp (z)");
  } catch (error) {
    return isoString;
  }
}
