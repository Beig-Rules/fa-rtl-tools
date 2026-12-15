// fa-rtl-tools — zero-dependency Persian / RTL utilities for JavaScript.
// MIT License. See README.md for usage.

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹"; // U+06F0–U+06F9
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩"; // U+0660–U+0669
const LRM = "\u200E";

/** Convert Latin digits 0-9 to Persian digits ۰-۹. */
export function toFaDigits(input) {
  return String(input).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

/**
 * Convert Persian digits ۰-۹ and Arabic digits ٠-٩ to Latin 0-9.
 *
 * CRITICAL: the two ranges are matched SEPARATELY and narrowly.
 * A wide span such as /[۰-۹٠-۹]/ actually spans U+0660–U+06F9,
 * which swallows the Persian letters پ چ ژ گ ک ی. Never merge them.
 */
export function toEnDigits(input) {
  return String(input)
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/** Convert Latin digits 0-9 to Arabic-Indic digits ٠-٩. */
export function toArDigits(input) {
  return String(input).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
}

/**
 * Normalize Arabic-script text to Persian conventions:
 * ي→ی, ك→ک, ة→ه, ى→ی, and strip tatweel (ـ) and Arabic diacritics.
 * ZWNJ (U+200C, نیم‌فاصله) is preserved.
 */
export function normalizeFa(input) {
  return String(input)
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ی")
    .replace(/ـ/g, "") // tatweel U+0640
    .replace(/[ً-ٰٟ]/g, ""); // diacritics U+064B–U+065F, U+0670
}

// ---------------------------------------------------------------------------
// Jalali (Persian) calendar — arithmetic algorithm (Borkowski / jalaali).
// ---------------------------------------------------------------------------

const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
  2192, 2262, 2324, 2394, 2456, 3178,
];

function div(a, b) {
  return Math.trunc(a / b);
}
function mod(a, b) {
  return a - Math.trunc(a / b) * b;
}

function jalCal(jy, withoutLeap) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jump = 0;
  for (let i = 1; i < bl; i += 1) {
    const jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (withoutLeap) return { leap: 0, gy, march };
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

function g2d(gy, gm, gd) {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy, jm, jd) {
  const r = jalCal(jy, true);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy, false);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
}

/** Gregorian (gy, gm, gd) → Jalali { jy, jm, jd }. Months are 1-based. */
export function gregorianToJalali(gy, gm, gd) {
  return d2j(g2d(gy, gm, gd));
}

/** Jalali (jy, jm, jd) → Gregorian { gy, gm, gd }. Months are 1-based. */
export function jalaliToGregorian(jy, jm, jd) {
  return d2g(j2d(jy, jm, jd));
}

/** True if the Jalali year is a leap year (اسفند has 30 days). */
export function isLeapJalaliYear(jy) {
  return jalCal(jy, false).leap === 0;
}

export const JALALI_MONTHS = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
];

/**
 * Format a Jalali date as e.g. "۲۴ آذر ۱۴۰۵".
 * Accepts (jy, jm, jd), a { jy, jm, jd } object, or a JS Date
 * (converted from its local Gregorian components).
 */
export function formatJalali(a, b, c) {
  let jy, jm, jd;
  if (a instanceof Date) {
    ({ jy, jm, jd } = gregorianToJalali(a.getFullYear(), a.getMonth() + 1, a.getDate()));
  } else if (a && typeof a === "object") {
    ({ jy, jm, jd } = a);
  } else {
    jy = a; jm = b; jd = c;
  }
  return `${toFaDigits(jd)} ${JALALI_MONTHS[jm - 1]} ${toFaDigits(jy)}`;
}

// ---------------------------------------------------------------------------
// Number to Persian words (0 … 999,999,999,999, negatives supported).
// ---------------------------------------------------------------------------

const ONES = ["صفر", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
const TEENS = ["ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده"];
const TENS = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
const HUNDREDS = ["", "صد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
const SCALES = ["", "هزار", "میلیون", "میلیارد"];

function threeDigitsToWords(n) {
  const parts = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) parts.push(HUNDREDS[h]);
  if (rest >= 10 && rest < 20) {
    parts.push(TEENS[rest - 10]);
  } else {
    const t = Math.floor(rest / 10);
    const o = rest % 10;
    if (t) parts.push(TENS[t]);
    if (o) parts.push(ONES[o]);
  }
  return parts.join(" و ");
}

/** 1234 → "یک هزار و دویست و سی و چهار". Range: |n| ≤ 999,999,999,999. */
export function numberToWordsFa(n) {
  if (!Number.isInteger(n)) throw new TypeError("numberToWordsFa expects an integer");
  if (Math.abs(n) > 999_999_999_999) throw new RangeError("numberToWordsFa supports |n| <= 999,999,999,999");
  if (n === 0) return ONES[0];
  if (n < 0) return `منفی ${numberToWordsFa(-n)}`;
  const groups = [];
  let rest = n;
  let scale = 0;
  while (rest > 0) {
    const group = rest % 1000;
    if (group) {
      const words = threeDigitsToWords(group);
      groups.unshift(SCALES[scale] ? `${words} ${SCALES[scale]}` : words);
    }
    rest = Math.floor(rest / 1000);
    scale += 1;
  }
  return groups.join(" و ");
}

// ---------------------------------------------------------------------------
// Slugify
// ---------------------------------------------------------------------------

const TRANSLITERATION = {
  "ا": "a", "آ": "a", "أ": "a", "إ": "e", "ب": "b", "پ": "p", "ت": "t",
  "ث": "s", "ج": "j", "چ": "ch", "ح": "h", "خ": "kh", "د": "d", "ذ": "z",
  "ر": "r", "ز": "z", "ژ": "zh", "س": "s", "ش": "sh", "ص": "s", "ض": "z",
  "ط": "t", "ظ": "z", "ع": "", "غ": "gh", "ف": "f", "ق": "gh", "ک": "k",
  "ك": "k", "گ": "g", "ل": "l", "م": "m", "ن": "n", "و": "v", "ه": "h",
  "ة": "h", "ی": "y", "ي": "y", "ى": "a", "ؤ": "o", "ئ": "y", "ء": "",
};

/**
 * "سلام دنیا" → "slam-dnya" by default (common-letter transliteration).
 * With { keepPersian: true } → "سلام-دنیا".
 */
export function slugifyFa(text, options = {}) {
  const keepPersian = Boolean(options.keepPersian);
  let s = toEnDigits(normalizeFa(String(text))).trim().toLowerCase();
  if (keepPersian) {
    s = s.replace(/[\s\u200C]+/g, "-").replace(/[^\u0600-\u06FFa-z0-9-]/g, "");
  } else {
    s = [...s].map((ch) => TRANSLITERATION[ch] ?? ch).join("");
    s = s.replace(/[\s\u200C]+/g, "-").replace(/[^a-z0-9-]/g, "");
  }
  return s.replace(/-+/g, "-").replace(/^-|-$/g, "");
}

// ---------------------------------------------------------------------------
// Bidi safety
// ---------------------------------------------------------------------------

/**
 * Wrap Latin / number runs in LRM (U+200E) marks so mixed Persian text
 * renders in the right order in Telegram, browsers, and terminals.
 * Idempotent: existing LRM marks are removed before wrapping.
 */
export function bidiSafe(text) {
  const clean = String(text).replace(/\u200E/g, "");
  return clean.replace(
    /[A-Za-z0-9]+(?:[._\-/@:+][A-Za-z0-9]+)*/g,
    (run) => `${LRM}${run}${LRM}`,
  );
}

// ---------------------------------------------------------------------------
// Money + sorting
// ---------------------------------------------------------------------------

/**
 * formatToman(1250000) → "۱٬۲۵۰٬۰۰۰ تومان".
 * Options: { suffix = true, separator = "٬" } — pass separator: "," for commas.
 */
export function formatToman(n, options = {}) {
  const { suffix = true, separator = "٬" } = options;
  const num = Number(n);
  if (!Number.isFinite(num)) throw new TypeError("formatToman expects a finite number");
  const sign = num < 0 ? "-" : "";
  const [intPart, fracPart] = String(Math.abs(num)).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  const body = fracPart ? `${grouped}٫${fracPart}` : grouped;
  return `${sign}${toFaDigits(body)}${suffix ? " تومان" : ""}`;
}

const faCollator =
  typeof Intl !== "undefined" && Intl.Collator ? new Intl.Collator("fa") : null;

/** Persian alphabetical comparator for Array.prototype.sort. */
export function compareFa(a, b) {
  const x = normalizeFa(String(a));
  const y = normalizeFa(String(b));
  if (faCollator) return faCollator.compare(x, y);
  return x < y ? -1 : x > y ? 1 : 0;
}
