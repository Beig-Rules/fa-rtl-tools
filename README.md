# fa-rtl-tools

[![Release](https://img.shields.io/github/v/release/Beig-Rules/fa-rtl-tools)](https://github.com/Beig-Rules/fa-rtl-tools/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Stars](https://img.shields.io/github/stars/Beig-Rules/fa-rtl-tools?style=social)](https://github.com/Beig-Rules/fa-rtl-tools)

**Zero-dependency Persian / RTL utilities for JavaScript *and* Python** — digits, Jalali calendar, number-to-words, bidi safety, slugify, Persian sorting — **plus an AI-agent pack** (Claude skill, AGENTS.md snippet, Cursor rules) that teaches your coding agent the Persian rules it keeps getting wrong.

🌐 **Live demo:** https://beig-rules.github.io/fa-rtl-tools/

> The bug this library exists to kill: `/[۰-۹٠-۹]/` looks like "Persian or Arabic digits" but actually spans U+0660–U+06F9 — swallowing the Persian letters **پ چ ژ گ ک ی**. fa-rtl-tools uses two separate narrow ranges, with a regression test to prove it.

## Install

```bash
# JavaScript (ESM, Node ≥ 18, browsers)
npm i github:Beig-Rules/fa-rtl-tools

# Python (≥ 3.9)
pip install git+https://github.com/Beig-Rules/fa-rtl-tools
```

## Usage — JavaScript

```js
import {
  toFaDigits, toEnDigits, toArDigits, normalizeFa,
  gregorianToJalali, jalaliToGregorian, isLeapJalaliYear, formatJalali,
  numberToWordsFa, slugifyFa, bidiSafe, formatToman, compareFa,
} from "fa-rtl-tools";

toFaDigits("سال 2026");                 // "سال ۲۰۲۶"
toEnDigits("پچژگکی ۱۲۳ ٤٥٦");           // "پچژگکی 123 456"  ← letters survive!
normalizeFa("يك كتاب");                  // "یک کتاب"
toArDigits("سال 2026");                  // "سال ٢٠٢٦"  (Arabic-Indic digits)
gregorianToJalali(2026, 12, 15);         // { jy: 1405, jm: 9, jd: 24 }
jalaliToGregorian(1405, 9, 24);          // { gy: 2026, gm: 12, gd: 15 }
isLeapJalaliYear(1403);                  // true
formatJalali(1405, 9, 24);               // "۲۴ آذر ۱۴۰۵"
numberToWordsFa(1234);                   // "یک هزار و دویست و سی و چهار"
slugifyFa("سلام دنیا");                  // "slam-dnya"
slugifyFa("سلام دنیا", { keepPersian: true }); // "سلام-دنیا"
formatToman(1250000);                    // "۱٬۲۵۰٬۰۰۰ تومان"
bidiSafe("قیمت iPhone 15 در تهران");     // Latin runs wrapped in LRM marks
["یزد", "اصفهان", "پارس"].sort(compareFa); // Persian alphabetical order
```

## Usage — Python

```python
from fa_rtl_tools import (
    to_fa_digits, to_en_digits, to_ar_digits, normalize_fa,
    gregorian_to_jalali, jalali_to_gregorian, is_leap_jalali_year, format_jalali,
    number_to_words_fa, slugify_fa, bidi_safe, format_toman, fa_sort_key,
)

to_fa_digits("سال 2026")                 # "سال ۲۰۲۶"
to_en_digits("پچژگکی ۱۲۳ ٤٥٦")           # "پچژگکی 123 456"
normalize_fa("يك كتاب")                  # "یک کتاب"
to_ar_digits("سال 2026")                 # "سال ٢٠٢٦"  (Arabic-Indic digits)
gregorian_to_jalali(2026, 12, 15)        # (1405, 9, 24)
jalali_to_gregorian(1405, 9, 24)         # (2026, 12, 15)
is_leap_jalali_year(1403)                # True
format_jalali(1405, 9, 24)               # "۲۴ آذر ۱۴۰۵"
number_to_words_fa(1234)                 # "یک هزار و دویست و سی و چهار"
slugify_fa("سلام دنیا")                  # "slam-dnya"
format_toman(1250000)                    # "۱٬۲۵۰٬۰۰۰ تومان"
sorted(["یزد", "اصفهان", "پارس"], key=fa_sort_key)
```

Both implementations share identical behavior and test cases.

## 🤖 AI-agent pack

AI coding agents mangle Persian in predictable ways: the digit-range regex above, ي/ك instead of ی/ک, spaces instead of ZWNJ, `year - 621` date math, scrambled bidi order. The `agent/` folder fixes that — drop the rules into your agent's context:

| File | For | Install |
|---|---|---|
| [`agent/SKILL.md`](agent/SKILL.md) | Claude Code / Claude skills | Copy to `.claude/skills/fa-rtl-tools/SKILL.md` (or your skills directory) |
| [`agent/AGENTS.fa.md`](agent/AGENTS.fa.md) | Codex / any AGENTS.md or CLAUDE.md | Paste the snippet into your `AGENTS.md` / `CLAUDE.md` |
| [`agent/cursor-rules.mdc`](agent/cursor-rules.mdc) | Cursor | Copy to `.muse/rules/fa-rtl-tools.mdc` |

Covers: digit ranges, letter normalization, ZWNJ, Jalali conversion, bidi/LRM, Persian typography («»، ، ؛ ؟), number/money formatting, sorting, and a common-mistakes table.

## API

| JavaScript | Python | What it does |
|---|---|---|
| `toFaDigits(x)` | `to_fa_digits(x)` | 0-9 → ۰-۹ |
| `toEnDigits(x)` | `to_en_digits(x)` | ۰-۹ and ٠-٩ → 0-9 (narrow ranges!) |
| `toArDigits(x)` | `to_ar_digits(x)` | 0-9 → ٠-٩ |
| `normalizeFa(s)` | `normalize_fa(s)` | ي→ی, ك→ک, ة→ه, ى→ی; strip tatweel/diacritics; keep ZWNJ |
| `gregorianToJalali(gy,gm,gd)` | `gregorian_to_jalali(gy,gm,gd)` | → `{jy,jm,jd}` / tuple |
| `jalaliToGregorian(jy,jm,jd)` | `jalali_to_gregorian(jy,jm,jd)` | Inverse |
| `isLeapJalaliYear(jy)` | `is_leap_jalali_year(jy)` | Leap-year check |
| `formatJalali(...)` | `format_jalali(...)` | `"۲۴ آذر ۱۴۰۵"` |
| `numberToWordsFa(n)` | `number_to_words_fa(n)` | 0…999,999,999,999 in Persian words |
| `slugifyFa(s, {keepPersian})` | `slugify_fa(s, keep_persian=False)` | Latin slug or Persian slug |
| `bidiSafe(s)` | `bidi_safe(s)` | Wrap Latin/number runs in LRM (U+200E) |
| `formatToman(n, opts)` | `format_toman(n, ...)` | `۱٬۲۵۰٬۰۰۰ تومان` |
| `compareFa(a,b)` | `compare_fa(a,b)` / `fa_sort_key(s)` | Persian alphabetical order |
| `JALALI_MONTHS` | `JALALI_MONTHS` | Jalali month names, فروردین … اسفند |

## Tests

```bash
node --test                      # JavaScript (node:test)
python3 -m unittest discover     # Python (unittest)
```

---

<div dir="rtl" lang="fa">

## فارسی

**fa-rtl-tools** یک کتابخانه‌ی سبک و بدون وابستگی برای کار با متن فارسی و راست‌به‌چپ است؛ هم برای جاوااسکریپت و هم برای پایتون، با رفتار یکسان در هر دو.

- تبدیل ارقام فارسی، عربی و انگلیسی — با دو بازه‌ی باریک و جدا، تا حروف «پ چ ژ گ ک ی» هرگز خورده نشوند
- تبدیل تاریخ میلادی و شمسی (جلالی) و قالب‌بندی «۲۴ آذر ۱۴۰۵»
- تبدیل عدد به حروف فارسی تا ۹۹۹ میلیارد
- نرمال‌سازی حروف عربی به فارسی (ي→ی، ك→ک) با حفظ نیم‌فاصله
- امن‌سازی جهت متن (bidi) برای ترکیب فارسی با انگلیسی و عدد
- اسلاگ فارسی/لاتین، قالب‌بندی تومان و مرتب‌سازی الفبایی فارسی

به‌همراه **بسته‌ی ایجنت هوش مصنوعی**: یک اسکیل برای کلاد، یک قطعه‌ی آماده برای `AGENTS.md` و قوانین کرسر، تا ایجنت‌های کدنویسی قواعد فارسی را درست رعایت کنند. جزئیات در پوشه‌ی `agent/`.

**نصب:**

</div>

```bash
npm i github:Beig-Rules/fa-rtl-tools
pip install git+https://github.com/Beig-Rules/fa-rtl-tools
```

<div dir="rtl" lang="fa">

دموی زنده: https://beig-rules.github.io/fa-rtl-tools/

اگر به کارت آمد، یک ⭐ بده — ممنون!

</div>

**Related:** [awesome-rattle](https://beig-rules.github.io/awesome-rattle/) — A-to-Z guide to Anthropic's Rattle programming language (contracts & AnTT proofs) in English with Persian summaries; its Persian-digit example builds on this library's digit rules. آموزش زبان برنامه‌نویسی Rattle (رتل) به فارسی و انگلیسی.

## License

MIT © 2026 Beig-Rules

---

© 2026 [Beig-Rules](https://github.com/Beig-Rules) — follow for more Persian/RTL and local-first tools ⭐

<div dir="rtl" lang="fa">

© ۲۰۲۶ [Beig-Rules](https://github.com/Beig-Rules) — برای ابزارهای بیشتر فارسی/راست‌به‌چپ و لوکال‌فرست، دنبالم کن ⭐

</div>
