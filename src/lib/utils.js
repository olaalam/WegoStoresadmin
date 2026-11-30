import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Convert a File object to a Base64 data URL string.
 */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * Safely extract { ar, en, primary } from a localized string, JSON string, array, or object.
 */
export function parseLocalized(value) {
  if (value === null || value === undefined) {
    return { ar: "", en: "", primary: "" };
  }

  let parsed = value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        return { ar: value, en: "", primary: value };
      }
    } else {
      return { ar: value, en: "", primary: value };
    }
  }

  if (Array.isArray(parsed)) {
    const first = parsed[0] || "";
    const second = parsed[1] || "";
    return { ar: second || first, en: first, primary: first };
  }

  if (typeof parsed === "object") {
    const ar = parsed.ar || "";
    const en = parsed.en || "";
    const firstVal = Object.values(parsed).find((v) => typeof v === "string" && v) || "";
    return { ar, en, primary: ar || en || firstVal };
  }

  return { ar: String(parsed), en: "", primary: String(parsed) };
}
