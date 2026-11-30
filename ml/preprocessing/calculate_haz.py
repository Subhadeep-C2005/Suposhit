
import pandas as pd
from pathlib import Path
import math

PROJECT_DIR = Path(__file__).resolve().parents[2]

WHO_2006_FILE = (
    PROJECT_DIR / "ml/data/processed/who/separated/"
    "height_for_age_z_scores.csv"
)

WHO_2007_FILE = (
    PROJECT_DIR / "ml/data/processed/who_2007/"
    "height_for_age.csv"
)


def load_haz_references():
    who_2006 = pd.read_csv(WHO_2006_FILE)
    who_2007 = pd.read_csv(WHO_2007_FILE)

    return who_2006, who_2007


def calculate_haz(age_months, gender, height_cm, measurement_type=None):

    if not 0 <= age_months <= 228:
        raise ValueError("Age must be between 0 and 228 months")

    if height_cm <= 0:
        raise ValueError("Height or length must be positive")

    gender = gender.strip().lower()

    if gender not in ["boys", "girls"]:
        raise ValueError("Gender must be boys or girls")

    # Select the appropriate measurement method
    expected_type = "length" if age_months < 24 else "standing"

    if measurement_type is None:
        measurement_type = expected_type

    measurement_type = measurement_type.strip().lower()

    if measurement_type not in ["length", "standing"]:
        raise ValueError("Measurement type must be length or standing")

    # Load WHO references
    who_2006, who_2007 = load_haz_references()

    if age_months <= 60:
        references = who_2006

        source_part = (
            "0-to-2-years" if age_months < 24
            else "2-to-5-years"
        )

        references = references[
            references["source_file"].str.contains(source_part, na=False)
        ]

    else:
        references = who_2007

    reference = references[
        (references["Month"] == age_months) &
        (references["gender"] == gender)
    ]

    if reference.empty:
        raise ValueError("WHO reference not found")

    row = reference.iloc[0]

    # Convert measurements when technique differs from age convention
    adjusted_height = height_cm

    if age_months < 24 and measurement_type == "standing":
        adjusted_height += 0.7

    elif age_months >= 24 and measurement_type == "length":
        adjusted_height -= 0.7

    L = float(row["L"])
    M = float(row["M"])
    S = float(row["S"])

    if L == 0:
        z_score = math.log(adjusted_height / M) / S
    else:
        z_score = ((adjusted_height / M) ** L - 1) / (L * S)

    # WHO adjustment beyond +/-3 SD
    if z_score > 3:
        z_score = 3 + (
            (adjusted_height - float(row["SD3"])) /
            (float(row["SD3"]) - float(row["SD2"]))
        )

    elif z_score < -3:
        z_score = -3 + (
            (adjusted_height - float(row["SD3neg"])) /
            (float(row["SD2neg"]) - float(row["SD3neg"]))
        )

    return round(z_score, 3)


if __name__ == "__main__":
    result = calculate_haz(
        age_months=24,
        gender="boys",
        height_cm=85,
        measurement_type="standing"
    )

    print("HAZ:", result)
