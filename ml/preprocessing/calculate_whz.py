
import pandas as pd
import numpy as np
import math
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parents[2]

WHZ_FILE = (
    PROJECT_DIR / "ml/data/processed/who/separated/"
    "weight_for_height_z_scores.csv"
)


def calculate_whz(
    age_months,
    gender,
    weight_kg,
    height_cm,
    measurement_type=None
):
    if not 0 <= age_months <= 60:
        raise ValueError("WHZ is available only from 0 to 60 months")

    if weight_kg <= 0 or height_cm <= 0:
        raise ValueError("Weight and height must be positive")

    gender = gender.strip().lower()

    if gender not in ["boys", "girls"]:
        raise ValueError("Gender must be boys or girls")

    if measurement_type is None:
        measurement_type = (
            "length" if age_months < 24 else "standing"
        )

    measurement_type = measurement_type.strip().lower()

    if measurement_type not in ["length", "standing"]:
        raise ValueError("Measurement type must be length or standing")

    # Select the age-appropriate WHO reference.
    if age_months < 24:
        reference_column = "Length"

        if measurement_type == "standing":
            height_cm += 0.7

    else:
        reference_column = "Height"

        if measurement_type == "length":
            height_cm -= 0.7

    data = pd.read_csv(WHZ_FILE)

    references = data[
        (data["gender"] == gender) &
        (data[reference_column].notna())
    ].copy()

    references = references.sort_values(reference_column)

    min_value = references[reference_column].min()
    max_value = references[reference_column].max()

    if not min_value <= height_cm <= max_value:
        raise ValueError(
            f"Adjusted measurement {height_cm:.2f} cm is outside "
            f"the WHO reference range ({min_value}–{max_value} cm)"
        )

    # Interpolate LMS and SD values for the measured height.
    columns = ["L", "M", "S", "SD3neg", "SD2neg", "SD2", "SD3"]

    values = {}

    for column in columns:
        values[column] = float(
            np.interp(
                height_cm,
                references[reference_column],
                references[column]
            )
        )

    L = values["L"]
    M = values["M"]
    S = values["S"]

    # Calculate LMS z-score.
    if L == 0:
        z_score = math.log(weight_kg / M) / S
    else:
        z_score = ((weight_kg / M) ** L - 1) / (L * S)

    # WHO adjustment beyond +/- 3 SD.
    if z_score > 3:
        z_score = 3 + (
            (weight_kg - values["SD3"]) /
            (values["SD3"] - values["SD2"])
        )

    elif z_score < -3:
        z_score = -3 + (
            (weight_kg - values["SD3neg"]) /
            (values["SD2neg"] - values["SD3neg"])
        )

    return round(z_score, 3)


if __name__ == "__main__":
    result = calculate_whz(
        age_months=24,
        gender="boys",
        weight_kg=11.5,
        height_cm=85,
        measurement_type="standing"
    )

    print("WHZ:", result)
