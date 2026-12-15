import datetime
import unittest

from fa_rtl_tools import (
    bidi_safe,
    compare_fa,
    fa_sort_key,
    format_jalali,
    format_toman,
    gregorian_to_jalali,
    is_leap_jalali_year,
    jalali_to_gregorian,
    normalize_fa,
    number_to_words_fa,
    slugify_fa,
    to_ar_digits,
    to_en_digits,
    to_fa_digits,
)


class TestDigits(unittest.TestCase):
    def test_to_fa_digits(self):
        self.assertEqual(to_fa_digits("0123456789"), "۰۱۲۳۴۵۶۷۸۹")
        self.assertEqual(to_fa_digits(1405), "۱۴۰۵")
        self.assertEqual(to_fa_digits("سال 2026"), "سال ۲۰۲۶")

    def test_to_ar_digits(self):
        self.assertEqual(to_ar_digits("0123456789"), "٠١٢٣٤٥٦٧٨٩")

    def test_to_en_digits(self):
        self.assertEqual(to_en_digits("۰۱۲۳۴۵۶۷۸۹"), "0123456789")
        self.assertEqual(to_en_digits("٠١٢٣٤٥٦٧٨٩"), "0123456789")

    def test_regression_persian_letters_survive(self):
        # A wide regex span U+0660–U+06F9 would mangle پ چ ژ گ ک ی.
        self.assertEqual(to_en_digits("پچژگکی ۱۲۳ ٤٥٦"), "پچژگکی 123 456")
        self.assertEqual(to_en_digits("گفت‌وگو ۱۴۰۵"), "گفت‌وگو 1405")


class TestNormalize(unittest.TestCase):
    def test_arabic_letters(self):
        self.assertEqual(normalize_fa("يك كتاب"), "یک کتاب")
        self.assertEqual(normalize_fa("مدرسة"), "مدرسه")
        self.assertEqual(normalize_fa("موسى"), "موسی")

    def test_tatweel_and_diacritics(self):
        self.assertEqual(normalize_fa("کتـــاب"), "کتاب")
        self.assertEqual(normalize_fa("سَلَام"), "سلام")

    def test_keeps_zwnj(self):
        self.assertEqual(normalize_fa("می‌خواهم"), "می‌خواهم")
        self.assertIn("\u200c", normalize_fa("نیم‌فاصله"))


class TestJalali(unittest.TestCase):
    def test_gregorian_to_jalali_known_dates(self):
        self.assertEqual(gregorian_to_jalali(2026, 12, 15), (1405, 9, 24))
        self.assertEqual(gregorian_to_jalali(2024, 3, 20), (1403, 1, 1))
        self.assertEqual(gregorian_to_jalali(1979, 2, 11), (1357, 11, 22))
        self.assertEqual(gregorian_to_jalali(2000, 1, 1), (1378, 10, 11))

    def test_jalali_to_gregorian_known_dates(self):
        self.assertEqual(jalali_to_gregorian(1405, 9, 24), (2026, 12, 15))
        self.assertEqual(jalali_to_gregorian(1403, 1, 1), (2024, 3, 20))
        self.assertEqual(jalali_to_gregorian(1357, 11, 22), (1979, 2, 11))

    def test_roundtrip(self):
        for gy in range(1900, 2101, 7):
            for gm, gd in [(1, 1), (3, 20), (3, 21), (6, 15), (12, 31)]:
                jy, jm, jd = gregorian_to_jalali(gy, gm, gd)
                self.assertEqual(jalali_to_gregorian(jy, jm, jd), (gy, gm, gd))

    def test_leap_years(self):
        self.assertTrue(is_leap_jalali_year(1403))
        self.assertFalse(is_leap_jalali_year(1404))
        self.assertTrue(is_leap_jalali_year(1399))

    def test_format_jalali(self):
        self.assertEqual(format_jalali(1405, 9, 24), "۲۴ آذر ۱۴۰۵")
        self.assertEqual(format_jalali((1403, 1, 1)), "۱ فروردین ۱۴۰۳")
        self.assertEqual(format_jalali(datetime.date(2026, 12, 15)), "۲۴ آذر ۱۴۰۵")


class TestNumberWords(unittest.TestCase):
    def test_basics(self):
        cases = {
            0: "صفر", 1: "یک", 9: "نه", 10: "ده", 11: "یازده", 19: "نوزده",
            20: "بیست", 21: "بیست و یک", 99: "نود و نه", 100: "صد",
            101: "صد و یک", 115: "صد و پانزده", 999: "نهصد و نود و نه",
        }
        for n, words in cases.items():
            self.assertEqual(number_to_words_fa(n), words, n)

    def test_scales(self):
        self.assertEqual(number_to_words_fa(1000), "یک هزار")
        self.assertEqual(number_to_words_fa(1234), "یک هزار و دویست و سی و چهار")
        self.assertEqual(number_to_words_fa(100000), "صد هزار")
        self.assertEqual(number_to_words_fa(1000000), "یک میلیون")
        self.assertEqual(number_to_words_fa(2500000), "دو میلیون و پانصد هزار")
        self.assertEqual(number_to_words_fa(1000000000), "یک میلیارد")
        self.assertEqual(
            number_to_words_fa(999999999999),
            "نهصد و نود و نه میلیارد و نهصد و نود و نه میلیون و "
            "نهصد و نود و نه هزار و نهصد و نود و نه",
        )
        self.assertEqual(number_to_words_fa(-5), "منفی پنج")

    def test_rejects(self):
        with self.assertRaises(ValueError):
            number_to_words_fa(1000000000000)
        with self.assertRaises(TypeError):
            number_to_words_fa(1.5)


class TestSlugify(unittest.TestCase):
    def test_transliterates(self):
        self.assertEqual(slugify_fa("سلام دنیا"), "slam-dnya")
        self.assertEqual(slugify_fa("کتاب خوب"), "ktab-khvb")
        self.assertEqual(slugify_fa("تهران ۱۴۰۵!"), "thran-1405")

    def test_keep_persian(self):
        self.assertEqual(slugify_fa("سلام دنیا", keep_persian=True), "سلام-دنیا")
        self.assertEqual(
            slugify_fa("نیم‌فاصله تست", keep_persian=True), "نیم-فاصله-تست"
        )


class TestBidiMoneySort(unittest.TestCase):
    def test_bidi_safe(self):
        out = bidi_safe("قیمت iPhone 15 در تهران")
        self.assertEqual(out, "قیمت \u200eiPhone\u200e \u200e15\u200e در تهران")
        self.assertEqual(bidi_safe(out), out)
        self.assertEqual(bidi_safe("فقط فارسی"), "فقط فارسی")

    def test_format_toman(self):
        self.assertEqual(format_toman(1250000), "۱٬۲۵۰٬۰۰۰ تومان")
        self.assertEqual(format_toman(1250000, suffix=False), "۱٬۲۵۰٬۰۰۰")
        self.assertEqual(format_toman(1250000, separator=","), "۱,۲۵۰,۰۰۰ تومان")
        self.assertEqual(format_toman(0), "۰ تومان")
        self.assertEqual(format_toman(999), "۹۹۹ تومان")

    def test_compare_fa(self):
        words = ["یزد", "تهران", "اصفهان", "پارس", "بابل"]
        self.assertEqual(
            sorted(words, key=fa_sort_key),
            ["اصفهان", "بابل", "پارس", "تهران", "یزد"],
        )
        self.assertLess(compare_fa("چای", "حاجی"), 0)
        self.assertGreater(compare_fa("گربه", "کبوتر"), 0)


if __name__ == "__main__":
    unittest.main()
