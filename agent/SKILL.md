---
name: fa-rtl-tools
description: Persian (Farsi) / RTL text rules for AI agents — digit ranges, Jalali calendar, bidi/LRM, ZWNJ, Persian typography and number formatting. Use whenever generating, editing, or reviewing Persian text, RTL UI, or code that handles Persian strings, digits, or dates.
---

# Persian / RTL rules for AI agents

Follow these rules whenever you produce Persian text or code that touches it.
They prevent the mistakes AI agents make most often with Persian.

## 1. Digits — the range gotcha (read this first)

There are three digit sets:

| Set | Glyphs | Unicode |
|---|---|---|
| Latin | 0-9 | U+0030–U+0039 |
| Arabic-Indic | ٠١٢٣٤٥٦٧٨٩ | U+0660–U+0669 |
| Persian (Extended Arabic-Indic) | ۰۱۲۳۴۵۶۷۸۹ | U+06F0–U+06F9 |

**Never** write a regex like `/[۰-۹٠-۹]/` intending "Persian or Arabic digits".
That character class is parsed as the single span **U+0660–U+06F9**, which
also contains the Persian letters **پ چ ژ گ ک ی** (and more). Replacing with
it silently mangles words: `گفت‌وگو` becomes garbage.

Always use two separate narrow ranges:

```js
// ✅ correct
text.replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660));

// ❌ wrong — swallows پ چ ژ گ ک ی
text.replace(/[۰-۹٠-۹]/g, ...)
```

```python
# ✅ correct
re.sub(r"[۰-۹]", lambda m: str(ord(m.group()) - 0x06F0), text)
re.sub(r"[٠-٩]", lambda m: str(ord(m.group()) - 0x0660), text)
```

Regression test every digit converter with: `"پچژگکی ۱۲۳ ٤٥٦"` →
letters intact, digits converted: `"پچژگکی 123 456"`.

Display rule: Persian UI shows Persian digits (۰-۹). Code, URLs, IDs, phone
inputs, and machine-readable values keep Latin digits. Convert only at the
display boundary, and parse user input accepting all three sets.

## 2. Letters: Persian vs Arabic forms

Normalize Arabic-script input to Persian letters before storing/searching:

- ي (U+064A) → ی (U+06CC)
- ك (U+0643) → ک (U+06A9)
- ة (U+0629) → ه
- ى (U+0649) → ی
- Remove tatweel ـ (U+0640) and Arabic diacritics (U+064B–U+065F, U+0670)

Persian-only letters پ چ ژ گ must never be "simplified" to ب ج ز ک.

## 3. ZWNJ (نیم‌فاصله, U+200C)

Use ZWNJ — not a space, not nothing — inside compound words and with prefixes
and suffixes:

- می‌خواهم، نمی‌دانم (verbal prefixes می‌ / نمی‌)
- کتاب‌ها، خانه‌ام (plural/possessive suffixes)
- گفت‌وگو، دانش‌آموز (compounds)

Never strip ZWNJ when normalizing; it is meaningful. When slugifying, treat
ZWNJ like a word separator.

## 4. Jalali (Persian) calendar

- Months: فروردین، اردیبهشت، خرداد، تیر، مرداد، شهریور، مهر، آبان، آذر، دی، بهمن، اسفند
- Month lengths: 31×6, 30×5, اسفند 29 (30 in leap years).
- Never approximate conversion with `year - 621` or fixed day offsets — the
  year boundary (Nowruz) falls on 20/21 March and leap years follow a
  33-year-ish cycle. Use a real algorithm or library.
- Sanity anchors: 2026-12-15 = 1405-09-24 · 2024-03-20 = 1403-01-01 ·
  1979-02-11 = 1357-11-22.
- Format for humans: `۲۴ آذر ۱۴۰۵` (Persian digits, month name).
- Store dates in Gregorian/ISO in databases; convert only for display.
- Week starts Saturday; Friday is the weekend. Digits in dates are Persian
  in UI, Latin in APIs.

## 5. Bidi: mixing Persian with Latin/numbers

Persian is RTL; Latin words, numbers, URLs, and code are LTR. In mixed text
the visual order breaks around punctuation and numbers, especially in
Telegram, terminals, and plain-text contexts.

Fix: wrap each Latin/number run in LRM marks (U+200E LEFT-TO-RIGHT MARK):

```js
text.replace(/[A-Za-z0-9]+(?:[._\-/@:+][A-Za-z0-9]+)*/g, run => `\u200E${run}\u200E`)
```

In HTML prefer `dir="rtl"` on the container and `<bdi>` / `dir="ltr"` spans
for embedded Latin, prices, and phone numbers. Set `lang="fa" dir="rtl"` on
the root element of Persian pages. Prices and phone numbers are always LTR
runs even inside RTL text.

Sign placement: in RTL tables write the sign separated and visually before
the number for the reader (e.g. `+۹۰ میلیون`), and verify by rendering, not
by reading the logical string.

## 6. Persian typography

- Quotation marks: «گیومه» — not "…" or '…'.
- Punctuation: ، (comma U+060C) ، ؛ (semicolon U+061B) ، ؟ (question U+061F).
  No space before them, one space after: «سلام، دنیا؟»
- Ellipsis: … or سه‌نقطه; decimal separator ٫ (U+066B); thousands separator
  ٬ (U+066C): ۱٬۲۵۰٬۰۰۰.
- Percent sign ٪ (U+066A) goes before the number visually: ٪۵۰.
- Use a Persian font (e.g. Vazirmatn) with system fallback; Latin fallback
  fonts render Persian poorly and break digit shapes.

## 7. Numbers and money

- Group thousands: ۱۲۵۰۰۰۰ → ۱٬۲۵۰٬۰۰۰ تومان.
- Amounts in words for contracts/checks: 1234 →
  «یک هزار و دویست و سی و چهار» (join groups and parts with و).
  Scales: هزار، میلیون، میلیارد.
- Toman vs Rial: 1 تومان = 10 ریال. Never mix them silently; label the unit.
- Parse numeric input by first converting Persian/Arabic digits to Latin and
  removing ٬ , separators — with the narrow ranges from §1.

## 8. Sorting and search

- Sort with Persian collation: `new Intl.Collator('fa')` in JS; in Python use
  an explicit alphabet order
  (ا ب پ ت ث ج چ ح خ د ذ ر ز ژ س ش ص ض ط ظ ع غ ف ق ک گ ل م ن و ه ی).
  Code-point order is wrong (پ چ ژ گ ک ی land in the wrong places).
- Search matching: normalize both query and text identically (§2 + digits),
  so ي/ی and ۱۲۳/123 variants match.

## 9. Common mistakes table

| Mistake | Why it breaks | Fix |
|---|---|---|
| `/[۰-۹٠-۹]/` digit regex | Span U+0660–U+06F9 eats پ چ ژ گ ک ی | Two narrow ranges (§1) |
| ي / ك in Persian text | Arabic forms; search & sort miss | Normalize to ی / ک (§2) |
| Space instead of ZWNJ | می خواهم looks broken | می‌خواهم (§3) |
| `year - 621` date math | Wrong around Nowruz/leap years | Real Jalali algorithm (§4) |
| Latin digits in Persian UI | Looks foreign, bidi glitches | Persian digits at display (§1) |
| "quotes" and , ; ? | Wrong glyphs for Persian | «» ، ؛ ؟ (§6) |
| No dir="rtl" / no LRM | Mixed text renders scrambled | dir + LRM/bdi (§5) |
| Code-point sort | پ چ ژ گ out of order | Intl.Collator('fa') (§8) |
| Stripping ZWNJ in cleanup | Changes word meaning/spelling | Preserve U+200C (§3) |
| Toman/Rial unlabeled | 10× money errors | Always label the unit (§7) |

## 10. Library

These rules are implemented, tested, in
[fa-rtl-tools](https://github.com/Beig-Rules/fa-rtl-tools) — zero-dependency
JS (`toFaDigits`, `gregorianToJalali`, `numberToWordsFa`, `bidiSafe`, …) and
Python (`to_fa_digits`, `gregorian_to_jalali`, `number_to_words_fa`,
`bidi_safe`, …) with identical behavior. Prefer calling it over re-deriving
the logic.
