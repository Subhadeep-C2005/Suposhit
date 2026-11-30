
import pandas as pd
import math
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parents[2]

WHO_2006_FILE = (
    PROJECT_DIR / "ml/data/processed/who/separated/"
    "bmi_for_age_z_scores.csv"
)

WHO_2007_FILE = (
    PROJECT_DIR / "ml/data/processed/who_2007/"
    "bmi_for_age.csv"
)


def calculate_bmi(weight_kg, height_cm):
    if weight_kg <= 0 or height_cm <= 0:
        raise ValueError("Weight and height must be positive")

    height_m = height_cm / 100
    return weight_kg / (height_m ** 2)


def calculate_baz(age_months, gender, weight_kg, height_cm):

    if not 0 <= age_months <= 228:
        raise ValueError("BAZ is available from 0 to 228 months")

    gender = gender.strip().lower()

    if gender not in ["boys", "girls"]:
        raise ValueError("Gender must be boys or girls")

    bmi = calculate_bmi(weight_kg, height_cm)

    if age_months <= 60:
        data = pd.read_csv(WHO_2006_FILE)

        # Remove weekly infant records.
        data = data[data["Month"].notna()]

        # Select the correct WHO age-specific reference.
        if age_months < 24:
            reference_file = "0-to-2-years"
        else:
            reference_file = "2-to-5-years"

        data = data[
            data["source_file"].str.contains(
                reference_file,
                na=False
            )
        ]

    else:
        data = pd.read_csv(WHO_2007_FILE)

        # Keep WHO 2007 z-score reference rows.
        data = data[data["SD3neg"].notna()]

    reference = data[
        (data["Month"] == age_months) &
        (data["gender"] == gender)
    ]

    if reference.empty:
        raise ValueError("WHO BMI-for-age reference not found")

    row = reference.iloc[0]

    L = float(row["L"])
    M = float(row["M"])
    S = float(row["S"])

    if L == 0:
        z_score = math.log(bmi / M) / S
    else:
        z_score = ((bmi / M) ** L - 1) / (L * S)

    # WHO adjustment beyond +/- 3 SD.
    if z_score > 3:
        sd2 = float(row["SD2"])
        sd3 = float(row["SD3"])

        z_score = 3 + ((bmi - sd3) / (sd3 - sd2))

    elif z_score < -3:
        sd3neg = float(row["SD3neg"])
        sd2neg = float(row["SD2neg"])

        z_score = -3 + (
            (bmi - sd3neg) / (sd2neg - sd3neg)
        )

    return round(z_score, 3)


if __name__ == "__main__":

    bmi = calculate_bmi(11.5, 85)

    baz = calculate_baz(
        age_months=24,
        gender="boys",
        weight_kg=11.5,
        height_cm=85
    )

    print("BMI:", round(bmi, 3))
    print("BAZ:", baz)
