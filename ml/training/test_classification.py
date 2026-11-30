
import pandas as pd

from classify_nutritional_status import (
    classify_low_zscore,
    classify_whz,
    classify_baz,
    classify_muac
)

print("\n" + "=" * 65)
print("       SUPOSHIT CLASSIFICATION UNIT TESTS")
print("=" * 65)


# --------------------------------------------------
# 1. TEST LOW Z-SCORE CLASSIFICATION
# --------------------------------------------------

print("\n1. LOW Z-SCORE TESTS")

tests = [
    (-3.5, "Severe"),
    (-3.0, "Moderate"),
    (-2.5, "Moderate"),
    (-2.0, "Normal"),
    (0.0, "Normal")
]

for value, expected in tests:

    result = classify_low_zscore(
        value, "Normal", "Moderate", "Severe"
    )

    passed = result == expected

    print(
        f"{'PASS' if passed else 'FAIL'}: "
        f"Z={value} | Expected={expected} | Actual={result}"
    )


# --------------------------------------------------
# 2. TEST WHZ CLASSIFICATION
# --------------------------------------------------

print("\n2. WHZ TESTS")

whz_tests = [
    (-3.5, "Severely wasted"),
    (-3.0, "Moderately wasted"),
    (-2.5, "Moderately wasted"),
    (-2.0, "Normal weight-for-height"),
    (1.0, "Normal weight-for-height"),
    (1.5, "Possible risk of overweight"),
    (2.0, "Possible risk of overweight"),
    (2.5, "Overweight"),
    (3.0, "Overweight"),
    (3.5, "Obese")
]

for value, expected in whz_tests:

    row = pd.Series({
        "age_months": 36,
        "WHZ": value
    })

    result = classify_whz(row)

    passed = result == expected

    print(
        f"{'PASS' if passed else 'FAIL'}: "
        f"WHZ={value} | Expected={expected} | Actual={result}"
    )


# --------------------------------------------------
# 3. TEST BAZ CLASSIFICATION
# --------------------------------------------------

print("\n3. BAZ TESTS")

baz_tests = [
    (-3.5, "Severely thin"),
    (-3.0, "Thin"),
    (-2.5, "Thin"),
    (-2.0, "Normal BMI-for-age"),
    (0.0, "Normal BMI-for-age"),
    (1.0, "Normal BMI-for-age"),
    (1.5, "Overweight"),
    (2.0, "Overweight"),
    (2.5, "Obese")
]

for value, expected in baz_tests:

    row = pd.Series({
        "age_months": 120,
        "BAZ": value
    })

    result = classify_baz(row)

    passed = result == expected

    print(
        f"{'PASS' if passed else 'FAIL'}: "
        f"BAZ={value} | Expected={expected} | Actual={result}"
    )


# --------------------------------------------------
# 4. TEST MUAC CLASSIFICATION
# --------------------------------------------------

print("\n4. MUAC TESTS")

muac_tests = [
    (11.0, "Severe acute malnutrition screening threshold"),
    (11.5, "Moderate acute malnutrition screening threshold"),
    (12.0, "Moderate acute malnutrition screening threshold"),
    (12.5, "No low-MUAC threshold detected"),
    (13.0, "No low-MUAC threshold detected")
]

for value, expected in muac_tests:

    row = pd.Series({
        "age_months": 36,
        "muac_cm": value
    })

    result = classify_muac(row)

    passed = result == expected

    print(
        f"{'PASS' if passed else 'FAIL'}: "
        f"MUAC={value} cm | Expected={expected} | Actual={result}"
    )


# --------------------------------------------------
# 5. TEST AGE LIMITS
# --------------------------------------------------

print("\n5. AGE LIMIT TESTS")

row_whz = pd.Series({
    "age_months": 66,
    "WHZ": -2.5
})

row_baz = pd.Series({
    "age_months": 36,
    "BAZ": -2.5
})

row_muac = pd.Series({
    "age_months": 60,
    "muac_cm": 11.0
})

age_tests = [
    (
        classify_whz(row_whz),
        "Not applicable - outside reference age range"
    ),
    (
        classify_baz(row_baz),
        "Not used for this screening classification"
    ),
    (
        classify_muac(row_muac),
        "Not applicable - age outside MUAC range"
    )
]

for result, expected in age_tests:

    passed = result == expected

    print(
        f"{'PASS' if passed else 'FAIL'}: "
        f"Expected={expected} | Actual={result}"
    )


print("\n" + "=" * 65)
print("CLASSIFICATION TESTING COMPLETED!")
print("=" * 65)
