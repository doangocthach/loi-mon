// Small input validators for API bodies. Each returns the clean value or throws a
// ServiceError whose message names the field in Vietnamese, ready to show in a form.
import { badInput } from "@/lib/errors";

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function text(v: unknown, label: string, opts: { min?: number; max: number }): string {
  const min = opts.min ?? 1;
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length === 0 && min > 0) throw badInput(`Vui lòng nhập ${label}.`);
  if (s.length < min) throw badInput(`${capitalize(label)} cần ít nhất ${min} ký tự.`);
  if (s.length > opts.max) throw badInput(`${capitalize(label)} dài quá ${opts.max} ký tự.`);
  return s;
}

export function int(v: unknown, label: string, opts: { min: number; max: number }): number {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isInteger(n)) throw badInput(`${capitalize(label)} không hợp lệ.`);
  if (n < opts.min) throw badInput(`${capitalize(label)} tối thiểu là ${opts.min}.`);
  if (n > opts.max) throw badInput(`${capitalize(label)} tối đa là ${opts.max}.`);
  return n;
}

/** A record id or slug coming from the client. */
export function id(v: unknown, label: string): string {
  if (typeof v !== "string" || !/^[\w-]{1,64}$/.test(v)) throw badInput(`Vui lòng chọn ${label}.`);
  return v;
}

export function optionalId(v: unknown, label: string): string | null {
  return v === undefined || v === null || v === "" ? null : id(v, label);
}

export function oneOf<T extends string>(v: unknown, options: readonly T[], fallback: T): T {
  return options.includes(v as T) ? (v as T) : fallback;
}

/** Vietnamese phone number, normalised to the domestic form (0xxxxxxxxx). */
export function phoneVN(v: unknown): string {
  const raw = typeof v === "string" ? v.replace(/[\s.\-()]/g, "") : "";
  const domestic = raw.startsWith("+84") ? `0${raw.slice(3)}` : raw.startsWith("84") && raw.length === 11 ? `0${raw.slice(2)}` : raw;
  if (!domestic) throw badInput("Vui lòng nhập số điện thoại.");
  if (!/^0\d{9,10}$/.test(domestic)) throw badInput("Số điện thoại không đúng. Ví dụ: 0912 345 678.");
  return domestic;
}
