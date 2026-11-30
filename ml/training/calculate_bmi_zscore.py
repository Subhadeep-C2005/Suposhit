
import pandas as pd
import numpy as np

# Load child data
children = pd.read_csv(
    "ml/data/processed/child_growth_with_bmi.csv"
)

# Load WHO references
who_2006 = pd.read_csv(
    "ml/data/processed/who/separated/bmi_for_age_z_scores.csv"
)

who_2007 = pd.read_csv(
    "ml/data/processed/who_2007/bmi_for_age.csv"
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
    bmi = child["bmi"]

    # Select WHO reference
    if age <= 60:

        reference = who_2006

        # Resolve 24-month overlap
        source = (
            "0-to-2-years" if age < 24
            else "2-to-5-years"
        )

        selected = reference[
            (reference["gender"] == gender)
            & (reference["Month"] == age)
            & (reference["reference_type"] == "z_scores")
            & (reference["source_file"].str.contains(source))
        ]

        who_year = "WHO 2006"

    else:

        reference = who_2007

        selected = reference[
            (reference["gender"] == gender)
            & (reference["Month"] == age)
            & (reference["reference_type"] == "z_scores")
        ]

        who_year = "WHO 2007"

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
        z_score = np.log(bmi / M) / S
    else:
        z_score = ((bmi / M) ** L - 1) / (L * S)

    # Save result
    results.append({
        "child_id": child["child_id"],
        "age_months": age,
        "gender": child["gender"],
        "bmi": bmi,
        "L": L,
        "M": M,
        "S": S,
        "bmi_for_age_zscore": round(z_score, 3),
        "who_reference": who_year
    })

# Create output
result_df = pd.DataFrame(results)

output_file = (
    "ml/data/processed/bmi_for_age_zscores.csv"
)

result_df.to_csv(output_file, index=False)

print("\nBMI-for-age Z-score calculation completed!")
print("Saved:", output_file)

print("\nResults:")
print(result_df.to_string(index=False))
