
import pandas as pd
import numpy as np
from pathlib import Path

# Input files
CHILD_FILE = Path(
    "ml/data/processed/child_growth_with_measurement_type.csv"
)

WHO_FILE = Path(
    "ml/data/processed/who/separated/weight_for_height_z_scores.csv"
)

OUTPUT_FILE = Path(
    "ml/data/processed/weight_for_height_zscores.csv"
)

# Load datasets
children = pd.read_csv(CHILD_FILE)
who = pd.read_csv(WHO_FILE)

# Clean column names
who.columns = who.columns.astype(str).str.strip()

# WHO SD columns and corresponding Z-scores
SD_COLUMNS = {
    "SD3neg": -3,
    "SD2neg": -2,
    "SD1neg": -1,
    "SD0": 0,
    "SD1": 1,
    "SD2": 2,
    "SD3": 3
}


def interpolate(x, x1, x2, y1, y2):
    """Linear interpolation."""

    if x2 == x1:
        return y1

    return y1 + (x - x1) * (y2 - y1) / (x2 - x1)


def calculate_whz(child):

    # WHO 2006 WHZ applies only up to 60 completed months
    if child["age_months"] > 60:
        return None, "Not applicable - use WHO 2007 BAZ"

    gender = (
        "boys" if child["gender"].lower() == "male"
        else "girls"
    )

    measurement_type = child["measurement_type"].lower()

    measurement_column = (
        "Length" if measurement_type == "length"
        else "Height"
    )

    measurement = float(child["height_cm"])
    weight = float(child["weight_kg"])

    # Select the correct WHO reference
    reference = who[
        (who["gender"] == gender)
        & (
            who["source_file"].str.startswith(
                "wfl_" if measurement_type == "length"
                else "wfh_"
            )
        )
    ].copy()

    reference = reference.dropna(
        subset=[measurement_column, "SD0"]
    ).sort_values(measurement_column)

    # Check measurement range
    min_measurement = reference[measurement_column].min()
    max_measurement = reference[measurement_column].max()

    if not min_measurement <= measurement <= max_measurement:
        return None, "Measurement outside WHO reference range"

    # Interpolate reference weights for the child's measurement
    ref_row = {}

    for column in SD_COLUMNS:

        ref_row[column] = float(
            np.interp(
                measurement,
                reference[measurement_column],
                reference[column]
            )
        )

    # Get reference weights and Z-scores
    weights = [
        ref_row[column]
        for column in SD_COLUMNS
    ]

    z_scores = list(SD_COLUMNS.values())

    # Check weight range
    if weight < weights[0] or weight > weights[-1]:
        return None, "Weight outside available -3 to +3 SD boundaries"

    # Calculate WHZ using interpolation
    for i in range(len(weights) - 1):

        if weights[i] <= weight <= weights[i + 1]:

            z = interpolate(
                weight,
                weights[i],
                weights[i + 1],
                z_scores[i],
                z_scores[i + 1]
            )

            return round(z, 3), "WHO 2006"

    return None, "Could not calculate WHZ"


# Calculate WHZ for every child
results = []

for _, child in children.iterrows():

    whz, reference = calculate_whz(child)

    results.append({
        "child_id": child["child_id"],
        "age_months": child["age_months"],
        "gender": child["gender"],
        "measurement_type": child["measurement_type"],
        "measurement_cm": child["height_cm"],
        "weight_kg": child["weight_kg"],
        "WHZ": whz,
        "reference": reference
    })


# Create output DataFrame
result_df = pd.DataFrame(results)

# Save results
result_df.to_csv(OUTPUT_FILE, index=False)

# Display results
print("\n--- WHO Weight-for-Height Z-Scores ---")

print(result_df.to_string(index=False))

print("\nSaved successfully:", OUTPUT_FILE)
