
import pandas as pd
import numpy as np

# 1. Load child data
children = pd.read_csv(
    "ml/data/processed/child_growth_with_bmi.csv"
)

# 2. Load WHO reference files
who_2006 = pd.read_csv(
    "ml/data/processed/who/separated/weight_for_age_z_scores.csv"
)

who_2007 = pd.read_csv(
    "ml/data/processed/who_2007/weight_for_age.csv"
)

# 3. Normalize gender
gender_mapping = {
    "Male": "boys",
    "Female": "girls"
}

children["who_gender"] = children["gender"].map(
    gender_mapping
)

results = []

# 4. Calculate WAZ
for _, child in children.iterrows():

    age = child["age_months"]
    gender = child["who_gender"]
    weight = child["weight_kg"]

    # Select WHO reference
    if age <= 60:

        reference = who_2006
        who_year = "WHO 2006"

    elif age <= 120:

        reference = who_2007
        who_year = "WHO 2007"

    else:
        print(
            f"Skipping {child['child_id']}: "
            "WHO weight-for-age reference unavailable"
        )
        continue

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

    # LMS formula
    if L == 0:
        z_score = np.log(weight / M) / S
    else:
        z_score = ((weight / M) ** L - 1) / (L * S)

    results.append({
        "child_id": child["child_id"],
        "age_months": age,
        "gender": child["gender"],
        "weight_kg": weight,
        "L": L,
        "M": M,
        "S": S,
        "weight_for_age_zscore": round(z_score, 3),
        "who_reference": who_year
    })

# 5. Save results
result_df = pd.DataFrame(results)

output_file = (
    "ml/data/processed/weight_for_age_zscores.csv"
)

result_df.to_csv(output_file, index=False)

print("\nWeight-for-age Z-score calculation completed!")
print("Saved:", output_file)

print("\nResults:")
print(result_df.to_string(index=False))
