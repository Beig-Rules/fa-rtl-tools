import { test } from "node:test";
import assert from "node:assert/strict";
import {
  toFaDigits, toEnDigits, toArDigits, normalizeFa,
  gregorianToJalali, jalaliToGregorian, isLeapJalaliYear, formatJalali,
  numberToWordsFa, slugifyFa, bidiSafe, formatToman, compareFa,
} from "../src/index.js";

test("toFaDigits converts Latin digits", () => {
  assert.equal(toFaDigits("0123456789"), "۰۱۲۳۴۵۶۷۸۹");
  assert.equal(toFaDigits(1405), "۱۴۰۵");
  assert.equal(toFaDigits("سال 2026"), "سال ۲۰۲۶");
});

test("toArDigits converts Latin digits", () => {
  assert.equal(toArDigits("0123456789"), "٠١٢٣٤٥٦٧٨٩");
});

test("toEnDigits converts Persian and Arabic digits", () => {
  assert.equal(toEnDigits("۰۱۲۳۴۵۶۷۸۹"), "0123456789");
  assert.equal(toEnDigits("٠١٢٣٤٥٦٧٨٩"), "0123456789");
});

test("REGRESSION: toEnDigits never eats Persian letters پ چ ژ گ ک ی", () => {
  // A wide regex span U+0660–U+06F9 would mangle these letters.
  assert.equal(toEnDigits("پچژگکی ۱۲۳ ٤٥٦"), "پچژگکی 123 456");
  assert.equal(toEnDigits("گفت‌وگو ۱۴۰۵"), "گفت‌وگو 1405");
});

test("normalizeFa maps Arabic letters and strips tatweel/diacritics", () => {
  assert.equal(normalizeFa("يك كتاب"), "یک کتاب");
  assert.equal(normalizeFa("مدرسة"), "مدرسه");
  assert.equal(normalizeFa("موسى"), "موسی");
  assert.equal(normalizeFa("کتـــاب"), "کتاب");
  assert.equal(normalizeFa("سَلَام"), "سلام");
});

test("normalizeFa keeps ZWNJ", () => {
  assert.equal(normalizeFa("می‌خواهم"), "می‌خواهم");
  assert.ok(normalizeFa("نیم‌فاصله").includes("\u200C"));
});

test("gregorianToJalali known dates", () => {
  assert.deepEqual(gregorianToJalali(2026, 12, 15), { jy: 1405, jm: 9, jd: 24 });
  assert.deepEqual(gregorianToJalali(2024, 3, 20), { jy: 1403, jm: 1, jd: 1 });
  assert.deepEqual(gregorianToJalali(1979, 2, 11), { jy: 1357, jm: 11, jd: 22 });
  assert.deepEqual(gregorianToJalali(2000, 1, 1), { jy: 1378, jm: 10, jd: 11 });
});

test("jalaliToGregorian known dates", () => {
  assert.deepEqual(jalaliToGregorian(1405, 9, 24), { gy: 2026, gm: 12, gd: 15 });
  assert.deepEqual(jalaliToGregorian(1403, 1, 1), { gy: 2024, gm: 3, gd: 20 });
  assert.deepEqual(jalaliToGregorian(1357, 11, 22), { gy: 1979, gm: 2, gd: 11 });
});

test("Jalali roundtrip over a wide range", () => {
  for (let gy = 1900; gy <= 2100; gy += 7) {
    for (const [gm, gd] of [[1, 1], [3, 20], [3, 21], [6, 15], [12, 31]]) {
      const j = gregorianToJalali(gy, gm, gd);
      assert.deepEqual(jalaliToGregorian(j.jy, j.jm, j.jd), { gy, gm, gd });
    }
  }
});

test("isLeapJalaliYear", () => {
  assert.equal(isLeapJalaliYear(1403), true);
  assert.equal(isLeapJalaliYear(1404), false);
  assert.equal(isLeapJalaliYear(1399), true);
});

test("formatJalali", () => {
  assert.equal(formatJalali(1405, 9, 24), "۲۴ آذر ۱۴۰۵");
  assert.equal(formatJalali({ jy: 1403, jm: 1, jd: 1 }), "۱ فروردین ۱۴۰۳");
  assert.equal(formatJalali(new Date(2026, 11, 15)), "۲۴ آذر ۱۴۰۵");
});

test("numberToWordsFa basics", () => {
  assert.equal(numberToWordsFa(0), "صفر");
  assert.equal(numberToWordsFa(1), "یک");
  assert.equal(numberToWordsFa(9), "نه");
  assert.equal(numberToWordsFa(10), "ده");
  assert.equal(numberToWordsFa(11), "یازده");
  assert.equal(numberToWordsFa(19), "نوزده");
  assert.equal(numberToWordsFa(20), "بیست");
  assert.equal(numberToWordsFa(21), "بیست و یک");
  assert.equal(numberToWordsFa(99), "نود و نه");
  assert.equal(numberToWordsFa(100), "صد");
  assert.equal(numberToWordsFa(101), "صد و یک");
  assert.equal(numberToWordsFa(115), "صد و پانزده");
  assert.equal(numberToWordsFa(999), "نهصد و نود و نه");
});

test("numberToWordsFa scales", () => {
  assert.equal(numberToWordsFa(1000), "یک هزار");
  assert.equal(numberToWordsFa(1234), "یک هزار و دویست و سی و چهار");
  assert.equal(numberToWordsFa(100000), "صد هزار");
  assert.equal(numberToWordsFa(1000000), "یک میلیون");
  assert.equal(numberToWordsFa(2500000), "دو میلیون و پانصد هزار");
  assert.equal(numberToWordsFa(1000000000), "یک میلیارد");
  assert.equal(
    numberToWordsFa(999999999999),
    "نهصد و نود و نه میلیارد و نهصد و نود و نه میلیون و نهصد و نود و نه هزار و نهصد و نود و نه",
  );
  assert.equal(numberToWordsFa(-5), "منفی پنج");
});

test("numberToWordsFa rejects out-of-range / non-integer", () => {
  assert.throws(() => numberToWordsFa(1000000000000), RangeError);
  assert.throws(() => numberToWordsFa(1.5), TypeError);
});

test("slugifyFa transliterates by default", () => {
  assert.equal(slugifyFa("سلام دنیا"), "slam-dnya");
  assert.equal(slugifyFa("کتاب خوب"), "ktab-khvb");
  assert.equal(slugifyFa("تهران ۱۴۰۵!"), "thran-1405");
});

test("slugifyFa keepPersian", () => {
  assert.equal(slugifyFa("سلام دنیا", { keepPersian: true }), "سلام-دنیا");
  assert.equal(slugifyFa("نیم‌فاصله تست", { keepPersian: true }), "نیم-فاصله-تست");
});

test("bidiSafe wraps Latin runs in LRM and is idempotent", () => {
  const out = bidiSafe("قیمت iPhone 15 در تهران");
  assert.equal(out, "قیمت \u200EiPhone\u200E \u200E15\u200E در تهران");
  assert.equal(bidiSafe(out), out);
  assert.equal(bidiSafe("فقط فارسی"), "فقط فارسی");
});

test("formatToman", () => {
  assert.equal(formatToman(1250000), "۱٬۲۵۰٬۰۰۰ تومان");
  assert.equal(formatToman(1250000, { suffix: false }), "۱٬۲۵۰٬۰۰۰");
  assert.equal(formatToman(1250000, { separator: "," }), "۱,۲۵۰,۰۰۰ تومان");
  assert.equal(formatToman(0), "۰ تومان");
  assert.equal(formatToman(999), "۹۹۹ تومان");
});

test("compareFa sorts Persian alphabetically", () => {
  const words = ["یزد", "تهران", "اصفهان", "پارس", "بابل"];
  assert.deepEqual([...words].sort(compareFa), ["اصفهان", "بابل", "پارس", "تهران", "یزد"]);
  assert.ok(compareFa("چای", "حاجی") < 0);
  assert.ok(compareFa("گربه", "کبوتر") > 0);
});
