
import pandas as pd
from pathlib import Path
import math

PROJECT_DIR = Path(__file__).resolve().parents[2]

WHO_2006_FILE = (
    PROJECT_DIR / "ml/data/processed/who/separated/"
    "weight_for_age_z_scores.csv"
)

WHO_2007_FILE = (
    PROJECT_DIR / "ml/data/processed/who_2007/"
    "weight_for_age.csv"
)


def load_waz_references():
    who_2006 = pd.read_csv(WHO_2006_FILE)
    who_2007 = pd.read_csv(WHO_2007_FILE)

    # Keep monthly rows only; exclude weekly infant references
    who_2006 = who_2006[who_2006["Month"].notna()]

    return who_2006, who_2007


def calculate_waz(age_months, gender, weight_kg):

    if not 0 <= age_months <= 120:
        raise ValueError("WAZ is available only from 0 to 120 months")

    if weight_kg <= 0:
        raise ValueError("Weight must be positive")

    gender = gender.strip().lower()

    if gender not in ["boys", "girls"]:
        raise ValueError("Gender must be boys or girls")

    who_2006, who_2007 = load_waz_references()

    # Select the correct WHO reference
    if age_months <= 60:
        references = who_2006
    else:
        references = who_2007

    reference = references[
        (references["Month"] == age_months) &
        (references["gender"] == gender)
    ]

    if reference.empty:
        raise ValueError("WHO WAZ reference not found")

    row = reference.iloc[0]

    L = float(row["L"])
    M = float(row["M"])
    S = float(row["S"])

    # LMS Z-score calculation
    if L == 0:
        z_score = math.log(weight_kg / M) / S
    else:
        z_score = ((weight_kg / M) ** L - 1) / (L * S)

    # WHO adjustment beyond +/-3 SD
    if z_score > 3:
        z_score = 3 + (
            (weight_kg - float(row["SD3"])) /
            (float(row["SD3"]) - float(row["SD2"]))
        )

    elif z_score < -3:
        z_score = -3 + (
            (weight_kg - float(row["SD3neg"])) /
            (float(row["SD2neg"]) - float(row["SD3neg"]))
        )

    return round(z_score, 3)


if __name__ == "__main__":

    result = calculate_waz(
        age_months=24,
        gender="boys",
        weight_kg=11.5
    )

    print("WAZ:", result)
