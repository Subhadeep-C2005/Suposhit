
import unittest

from ml.preprocessing.calculate_haz import calculate_haz
from ml.preprocessing.calculate_waz import calculate_waz
from ml.preprocessing.calculate_whz import calculate_whz
from ml.preprocessing.calculate_baz import calculate_baz, calculate_bmi


class TestGrowthIndicators(unittest.TestCase):

    # HAZ tests
    def test_haz_valid_input(self):
        result = calculate_haz(24, "boys", 85, "standing")
        self.assertAlmostEqual(result, -0.693, places=3)

    def test_haz_invalid_age(self):
        with self.assertRaises(ValueError):
            calculate_haz(-1, "boys", 85)

    def test_haz_upper_age_boundary(self):
        result = calculate_haz(228, "boys", 170, "standing")
        self.assertIsInstance(result, float)

    # WAZ tests
    def test_waz_valid_input(self):
        result = calculate_waz(24, "boys", 11.5)
        self.assertAlmostEqual(result, -0.482, places=3)

    def test_waz_invalid_weight(self):
        with self.assertRaises(ValueError):
            calculate_waz(24, "boys", 0)

    def test_waz_upper_age_boundary(self):
        result = calculate_waz(120, "boys", 31)
        self.assertIsInstance(result, float)

    # WHZ tests
    def test_whz_valid_input(self):
        result = calculate_whz(24, "boys", 11.5, 85, "standing")
        self.assertAlmostEqual(result, -0.181, places=3)

    def test_whz_invalid_age(self):
        with self.assertRaises(ValueError):
            calculate_whz(61, "boys", 11.5, 85)

    def test_whz_upper_age_boundary(self):
        result = calculate_whz(60, "girls", 18, 110, "standing")
        self.assertIsInstance(result, float)

    # BMI tests
    def test_bmi_valid_input(self):
        result = calculate_bmi(11.5, 85)
        self.assertAlmostEqual(result, 15.917, places=3)

    # BAZ tests
    def test_baz_valid_input(self):
        result = calculate_baz(24, "boys", 11.5, 85)
        self.assertAlmostEqual(result, -0.082, places=3)

    def test_baz_girls_valid_input(self):
        result = calculate_baz(24, "girls", 11.0, 84)
        self.assertAlmostEqual(result, -0.075, places=3)

    def test_baz_invalid_age(self):
        with self.assertRaises(ValueError):
            calculate_baz(229, "boys", 11.5, 85)

    def test_baz_lower_age_boundary(self):
        result = calculate_baz(0, "boys", 3.3, 50)
        self.assertIsInstance(result, float)

    def test_baz_upper_age_boundary(self):
        result = calculate_baz(228, "boys", 60, 170)
        self.assertIsInstance(result, float)

    def test_baz_reference_transition_at_24_months(self):
        result_23 = calculate_baz(23, "boys", 11.5, 85)
        result_24 = calculate_baz(24, "boys", 11.5, 85)

        self.assertIsInstance(result_23, float)
        self.assertIsInstance(result_24, float)
        self.assertNotEqual(result_23, result_24)

    def test_baz_who_2006_to_2007_transition(self):
        result_60 = calculate_baz(60, "boys", 18, 110)
        result_61 = calculate_baz(61, "boys", 18, 110)

        self.assertIsInstance(result_60, float)
        self.assertIsInstance(result_61, float)

    def test_baz_who_2007_upper_boundary(self):
        result = calculate_baz(228, "boys", 60, 170)
        self.assertIsInstance(result, float)


if __name__ == "__main__":
    unittest.main(verbosity=2)
