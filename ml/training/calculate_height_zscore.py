
import pandas as pd
import numpy as np

# Load child data
children = pd.read_csv(
    "ml/data/processed/child_growth_with_bmi.csv"
)

# Load WHO reference files
who_2006 = pd.read_csv(
    "ml/data/processed/who/separated/height_for_age_z_scores.csv"
)

who_2007 = pd.read_csv(
    "ml/data/processed/who_2007/height_for_age.csv"
)

# Normalize gender
gender_mapping = {
    "Male": "boys",
    "Female": "girls"
}

children["who_gender"] = children["gender"].map(
    gender_mapping
)

results = []

for _, child in children.iterrows():

    age = child["age_months"]
    gender = child["who_gender"]
    height = child["height_cm"]

    # Select WHO reference
    if age <= 60:

        reference = who_2006
        who_year = "WHO 2006"

        if age < 24:
            source = "0-to-2-years"
        else:
            source = "2-to-5-years"

        selected = reference[
            (reference["gender"] == gender)
            & (reference["Month"] == age)
            & (reference["reference_type"] == "z_scores")
            & (reference["source_file"].str.contains(source))
        ]

    else:

        reference = who_2007
        who_year = "WHO 2007"

        selected = reference[
            (reference["gender"] == gender)
            & (reference["Month"] == age)
            & (reference["reference_type"] == "z_scores")
        ]

    if len(selected) != 1:
        print(
            f"Skipping {child['child_id']}: "
            "reference row not unique"
        )
        continue

    ref = selected.iloc[0]

    L = ref["L"]
    M = ref["M"]
    S = ref["S"]

    # LMS calculation
    if L == 0:
        z_score = np.log(height / M) / S
    else:
        z_score = ((height / M) ** L - 1) / (L * S)

    results.append({
        "child_id": child["child_id"],
        "age_months": age,
        "gender": child["gender"],
        "height_cm": height,
        "L": L,
        "M": M,
        "S": S,
        "height_for_age_zscore": round(z_score, 3),
        "who_reference": who_year
    })

# Save results
result_df = pd.DataFrame(results)

output_file = (
    "ml/data/processed/height_for_age_zscores.csv"
)

result_df.to_csv(output_file, index=False)

print("\nHeight-for-age Z-score calculation completed!")
print("Saved:", output_file)

print("\nResults:")
print(result_df.to_string(index=False))
