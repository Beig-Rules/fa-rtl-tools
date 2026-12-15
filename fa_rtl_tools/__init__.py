"""fa-rtl-tools — zero-dependency Persian / RTL utilities for Python.

MIT License. See README.md for usage. Mirrors the JavaScript API
(snake_case here, camelCase there) with identical behavior.
"""

from __future__ import annotations

import datetime
import re

__version__ = "1.0.0"

__all__ = [
    "to_fa_digits",
    "to_en_digits",
    "to_ar_digits",
    "normalize_fa",
    "gregorian_to_jalali",
    "jalali_to_gregorian",
    "is_leap_jalali_year",
    "JALALI_MONTHS",
    "format_jalali",
    "number_to_words_fa",
    "slugify_fa",
    "bidi_safe",
    "format_toman",
    "compare_fa",
    "fa_sort_key",
]

_FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹"  # U+06F0–U+06F9
_AR_DIGITS = "٠١٢٣٤٥٦٧٨٩"  # U+0660–U+0669
_LRM = "\u200e"


def to_fa_digits(value) -> str:
    """Convert Latin digits 0-9 to Persian digits ۰-۹."""
    return re.sub(r"[0-9]", lambda m: _FA_DIGITS[int(m.group())], str(value))


def to_en_digits(value) -> str:
    """Convert Persian digits ۰-۹ and Arabic digits ٠-٩ to Latin 0-9.

    CRITICAL: the two ranges are matched SEPARATELY and narrowly.
    A wide span such as [۰-۹٠-٩] actually spans U+0660–U+06F9,
    which swallows the Persian letters پ چ ژ گ ک ی. Never merge them.
    """
    s = re.sub(r"[۰-۹]", lambda m: str(ord(m.group()) - 0x06F0), str(value))
    return re.sub(r"[٠-٩]", lambda m: str(ord(m.group()) - 0x0660), s)


def to_ar_digits(value) -> str:
    """Convert Latin digits 0-9 to Arabic-Indic digits ٠-٩."""
    return re.sub(r"[0-9]", lambda m: _AR_DIGITS[int(m.group())], str(value))


_DIACRITICS = re.compile(r"[\u064b-\u065f\u0670]")


def normalize_fa(value) -> str:
    """Normalize Arabic-script text to Persian conventions.

    ي→ی, ك→ک, ة→ه, ى→ی, and strip tatweel (ـ) and Arabic diacritics.
    ZWNJ (U+200C, نیم‌فاصله) is preserved.
    """
    s = str(value)
    s = s.replace("ي", "ی").replace("ك", "ک").replace("ة", "ه").replace("ى", "ی")
    s = s.replace("\u0640", "")  # tatweel
    return _DIACRITICS.sub("", s)


# ---------------------------------------------------------------------------
# Jalali (Persian) calendar — arithmetic algorithm (Borkowski / jalaali).
# ---------------------------------------------------------------------------

_BREAKS = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
    2192, 2262, 2324, 2394, 2456, 3178,
]


def _div(a: int, b: int) -> int:
    return int(a / b)  # truncate toward zero, like the reference algorithm


def _mod(a: int, b: int) -> int:
    return a - int(a / b) * b


def _jal_cal(jy: int, without_leap: bool):
    gy = jy + 621
    leap_j = -14
    jp = _BREAKS[0]
    jump = 0
    for jm in _BREAKS[1:]:
        jump = jm - jp
        if jy < jm:
            break
        leap_j += _div(jump, 33) * 8 + _div(_mod(jump, 33), 4)
        jp = jm
    n = jy - jp
    leap_j += _div(n, 33) * 8 + _div(_mod(n, 33) + 3, 4)
    if _mod(jump, 33) == 4 and jump - n == 4:
        leap_j += 1
    leap_g = _div(gy, 4) - _div((_div(gy, 100) + 1) * 3, 4) - 150
    march = 20 + leap_j - leap_g
    if without_leap:
        return 0, gy, march
    if jump - n < 6:
        n = n - jump + _div(jump + 4, 33) * 33
    leap = _mod(_mod(n + 1, 33) - 1, 4)
    if leap == -1:
        leap = 4
    return leap, gy, march


def _g2d(gy: int, gm: int, gd: int) -> int:
    d = (
        _div((gy + _div(gm - 8, 6) + 100100) * 1461, 4)
        + _div(153 * _mod(gm + 9, 12) + 2, 5)
        + gd
        - 34840408
    )
    return d - _div(_div(gy + 100100 + _div(gm - 8, 6), 100) * 3, 4) + 752


def _d2g(jdn: int):
    j = 4 * jdn + 139361631
    j = j + _div(_div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908
    i = _div(_mod(j, 1461), 4) * 5 + 308
    gd = _div(_mod(i, 153), 5) + 1
    gm = _mod(_div(i, 153), 12) + 1
    gy = _div(j, 1461) - 100100 + _div(8 - gm, 6)
    return gy, gm, gd


def _j2d(jy: int, jm: int, jd: int) -> int:
    _, gy, march = _jal_cal(jy, True)
    return _g2d(gy, 3, march) + (jm - 1) * 31 - _div(jm, 7) * (jm - 7) + jd - 1


def _d2j(jdn: int):
    gy, _, _ = _d2g(jdn)
    jy = gy - 621
    leap, _, march = _jal_cal(jy, False)
    k = jdn - _g2d(gy, 3, march)
    if k >= 0:
        if k <= 185:
            return jy, 1 + _div(k, 31), _mod(k, 31) + 1
        k -= 186
    else:
        jy -= 1
        k += 179
        if leap == 1:
            k += 1
    return jy, 7 + _div(k, 30), _mod(k, 30) + 1


def gregorian_to_jalali(gy: int, gm: int, gd: int):
    """Gregorian (gy, gm, gd) → Jalali (jy, jm, jd) tuple. Months 1-based."""
    return _d2j(_g2d(gy, gm, gd))


def jalali_to_gregorian(jy: int, jm: int, jd: int):
    """Jalali (jy, jm, jd) → Gregorian (gy, gm, gd) tuple. Months 1-based."""
    return _d2g(_j2d(jy, jm, jd))


def is_leap_jalali_year(jy: int) -> bool:
    """True if the Jalali year is a leap year (اسفند has 30 days)."""
    return _jal_cal(jy, False)[0] == 0


JALALI_MONTHS = [
    "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
    "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
]


def format_jalali(a, b=None, c=None) -> str:
    """Format a Jalali date as e.g. "۲۴ آذر ۱۴۰۵".

    Accepts (jy, jm, jd), a (jy, jm, jd) tuple, or a datetime.date
    (converted from its Gregorian components).
    """
    if isinstance(a, (datetime.date, datetime.datetime)):
        jy, jm, jd = gregorian_to_jalali(a.year, a.month, a.day)
    elif isinstance(a, (tuple, list)):
        jy, jm, jd = a
    else:
        jy, jm, jd = a, b, c
    return f"{to_fa_digits(jd)} {JALALI_MONTHS[jm - 1]} {to_fa_digits(jy)}"


# ---------------------------------------------------------------------------
# Number to Persian words (0 … 999,999,999,999, negatives supported).
# ---------------------------------------------------------------------------

_ONES = ["صفر", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"]
_TEENS = ["ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده"]
_TENS = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"]
_HUNDREDS = ["", "صد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"]
_SCALES = ["", "هزار", "میلیون", "میلیارد"]


def _three_digits_to_words(n: int) -> str:
    parts = []
    h, rest = divmod(n, 100)
    if h:
        parts.append(_HUNDREDS[h])
    if 10 <= rest < 20:
        parts.append(_TEENS[rest - 10])
    else:
        t, o = divmod(rest, 10)
        if t:
            parts.append(_TENS[t])
        if o:
            parts.append(_ONES[o])
    return " و ".join(parts)


def number_to_words_fa(n: int) -> str:
    """1234 → "یک هزار و دویست و سی و چهار". Range: |n| ≤ 999,999,999,999."""
    if not isinstance(n, int) or isinstance(n, bool):
        raise TypeError("number_to_words_fa expects an int")
    if abs(n) > 999_999_999_999:
        raise ValueError("number_to_words_fa supports |n| <= 999,999,999,999")
    if n == 0:
        return _ONES[0]
    if n < 0:
        return f"منفی {number_to_words_fa(-n)}"
    groups = []
    rest, scale = n, 0
    while rest > 0:
        rest, group = divmod(rest, 1000)
        if group:
            words = _three_digits_to_words(group)
            groups.append(f"{words} {_SCALES[scale]}" if _SCALES[scale] else words)
        scale += 1
    return " و ".join(reversed(groups))


# ---------------------------------------------------------------------------
# Slugify
# ---------------------------------------------------------------------------

_TRANSLITERATION = {
    "ا": "a", "آ": "a", "أ": "a", "إ": "e", "ب": "b", "پ": "p", "ت": "t",
    "ث": "s", "ج": "j", "چ": "ch", "ح": "h", "خ": "kh", "د": "d", "ذ": "z",
    "ر": "r", "ز": "z", "ژ": "zh", "س": "s", "ش": "sh", "ص": "s", "ض": "z",
    "ط": "t", "ظ": "z", "ع": "", "غ": "gh", "ف": "f", "ق": "gh", "ک": "k",
    "ك": "k", "گ": "g", "ل": "l", "م": "m", "ن": "n", "و": "v", "ه": "h",
    "ة": "h", "ی": "y", "ي": "y", "ى": "a", "ؤ": "o", "ئ": "y", "ء": "",
}


def slugify_fa(text, keep_persian: bool = False) -> str:
    """'سلام دنیا' → 'slam-dnya'; with keep_persian=True → 'سلام-دنیا'."""
    s = to_en_digits(normalize_fa(str(text))).strip().lower()
    if keep_persian:
        s = re.sub(r"[\s\u200c]+", "-", s)
        s = re.sub(r"[^\u0600-\u06ffa-z0-9-]", "", s)
    else:
        s = "".join(_TRANSLITERATION.get(ch, ch) for ch in s)
        s = re.sub(r"[\s\u200c]+", "-", s)
        s = re.sub(r"[^a-z0-9-]", "", s)
    return re.sub(r"-+", "-", s).strip("-")


# ---------------------------------------------------------------------------
# Bidi safety
# ---------------------------------------------------------------------------

_LATIN_RUN = re.compile(r"[A-Za-z0-9]+(?:[._\-/@:+][A-Za-z0-9]+)*")


def bidi_safe(text) -> str:
    """Wrap Latin / number runs in LRM (U+200E) marks.

    Keeps mixed Persian text in the right visual order in Telegram,
    browsers, and terminals. Idempotent.
    """
    clean = str(text).replace(_LRM, "")
    return _LATIN_RUN.sub(lambda m: f"{_LRM}{m.group()}{_LRM}", clean)


# ---------------------------------------------------------------------------
# Money + sorting
# ---------------------------------------------------------------------------


def format_toman(n, suffix: bool = True, separator: str = "٬") -> str:
    """format_toman(1250000) → '۱٬۲۵۰٬۰۰۰ تومان'. separator=',' for commas."""
    num = float(n)
    sign = "-" if num < 0 else ""
    text = repr(abs(num))
    if text.endswith(".0"):
        text = text[:-2]
    int_part, _, frac_part = text.partition(".")
    grouped = re.sub(r"\B(?=(\d{3})+(?!\d))", separator, int_part)
    body = f"{grouped}٫{frac_part}" if frac_part else grouped
    return f"{sign}{to_fa_digits(body)}{' تومان' if suffix else ''}"


# Persian alphabetical order (آ sorts with ا at the head).
_FA_ALPHABET = "آابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی"
_FA_RANK = {ch: i for i, ch in enumerate(_FA_ALPHABET)}


def fa_sort_key(text):
    """Sort key implementing Persian alphabetical order (for sorted(key=...))."""
    s = normalize_fa(str(text))
    return tuple(
        _FA_RANK.get(ch, len(_FA_ALPHABET) + ord(ch))
        for ch in s
        if ch not in (" ", "\u200c")
    )


def compare_fa(a, b) -> int:
    """Persian alphabetical comparator: -1, 0, or 1."""
    ka, kb = fa_sort_key(a), fa_sort_key(b)
    return (ka > kb) - (ka < kb)
