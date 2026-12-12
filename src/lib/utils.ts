import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type CategoricalRating =
  | "strong_hire"
  | "hire"
  | "leaning_hire"
  | "leaning_no"
  | "no_hire";

export function ratingToScore(rating: CategoricalRating): number {
  const map: Record<CategoricalRating, number> = {
    strong_hire: 95,
    hire: 80,
    leaning_hire: 65,
    leaning_no: 45,
    no_hire: 25,
  };
  const raw = map[rating] ?? 60;
  return Math.round(raw / 5) * 5;
}
