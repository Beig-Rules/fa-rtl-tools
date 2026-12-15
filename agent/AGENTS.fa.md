# Persian / RTL rules (paste into AGENTS.md or CLAUDE.md)

```markdown
## Persian (Farsi) / RTL

- Digits: Persian UI uses ۰-۹ (U+06F0–U+06F9); Arabic digits are ٠-٩
  (U+0660–U+0669); code/URLs/IDs keep Latin 0-9. Convert only at the
  display boundary; parse input accepting all three sets.
- NEVER write `/[۰-۹٠-۹]/` — that span (U+0660–U+06F9) swallows the
  Persian letters پ چ ژ گ ک ی. Use two separate narrow ranges:
  `/[۰-۹]/` and `/[٠-٩]/`. Regression test: "پچژگکی ۱۲۳ ٤٥٦" must keep
  its letters and convert only the digits.
- Normalize Arabic letters to Persian: ي→ی, ك→ک, ة→ه, ى→ی; strip
  tatweel ـ and diacritics; always preserve ZWNJ (U+200C, نیم‌فاصله):
  می‌خواهم، کتاب‌ها، گفت‌وگو.
- Jalali dates: never approximate with year-621; use a real algorithm.
  Anchors: 2026-12-15 = ۱۴۰۵-۰۹-۲۴, 2024-03-20 = ۱۴۰۳-۰۱-۰۱.
  Human format: «۲۴ آذر ۱۴۰۵». Store Gregorian/ISO, display Jalali.
- Bidi: wrap Latin/number runs in LRM (U+200E) in plain text/Telegram;
  in HTML use dir="rtl" + <bdi>/dir="ltr" for Latin, prices, phones.
- Typography: «گیومه»، ، ؛ ؟ with no space before; thousands separator
  ٬ (۱٬۲۵۰٬۰۰۰ تومان); percent ٪۵۰. Label تومان vs ریال (×10) always.
- Sorting: Intl.Collator('fa') in JS, explicit Persian alphabet order
  in Python — never code-point order.
- Prefer the fa-rtl-tools library (github.com/Beig-Rules/fa-rtl-tools)
  over re-implementing digit/Jalali/number-words logic.
```
