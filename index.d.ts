/** fa-rtl-tools — zero-dependency Persian / RTL utilities. */

export declare function toFaDigits(input: string | number): string;
/**
 * Persian ۰-۹ and Arabic ٠-٩ → Latin 0-9.
 * Uses two separate narrow ranges; a wide span would swallow پ چ ژ گ ک ی.
 */
export declare function toEnDigits(input: string | number): string;
export declare function toArDigits(input: string | number): string;
/** ي→ی, ك→ک, ة→ه, ى→ی; strips tatweel + diacritics; keeps ZWNJ. */
export declare function normalizeFa(input: string): string;

export interface JalaliDate {
  jy: number;
  jm: number;
  jd: number;
}
export interface GregorianDate {
  gy: number;
  gm: number;
  gd: number;
}

/** Gregorian → Jalali. Months are 1-based. */
export declare function gregorianToJalali(gy: number, gm: number, gd: number): JalaliDate;
/** Jalali → Gregorian. Months are 1-based. */
export declare function jalaliToGregorian(jy: number, jm: number, jd: number): GregorianDate;
export declare function isLeapJalaliYear(jy: number): boolean;
export declare const JALALI_MONTHS: string[];

/** "۲۴ آذر ۱۴۰۵" — accepts (jy, jm, jd), { jy, jm, jd }, or a Date. */
export declare function formatJalali(jy: number, jm: number, jd: number): string;
export declare function formatJalali(date: JalaliDate): string;
export declare function formatJalali(date: Date): string;

/** Persian words for an integer, |n| ≤ 999,999,999,999. */
export declare function numberToWordsFa(n: number): string;

export interface SlugifyOptions {
  keepPersian?: boolean;
}
export declare function slugifyFa(text: string, options?: SlugifyOptions): string;

/** Wrap Latin/number runs in LRM (U+200E) marks. Idempotent. */
export declare function bidiSafe(text: string): string;

export interface FormatTomanOptions {
  suffix?: boolean;
  separator?: string;
}
/** formatToman(1250000) → "۱٬۲۵۰٬۰۰۰ تومان" */
export declare function formatToman(n: number, options?: FormatTomanOptions): string;

/** Persian alphabetical comparator for Array.prototype.sort. */
export declare function compareFa(a: string, b: string): number;
