
import pandas as pd

# Load child data
children = pd.read_csv(
    "ml/data/processed/child_growth_with_bmi.csv"
)

# Load WHO references
who_2006 = pd.read_csv(
    "ml/data/processed/who/separated/weight_for_age_z_scores.csv"
)

who_2007 = pd.read_csv(
    "ml/data/processed/who_2007/weight_for_age.csv"
)

# Normalize gender
gender_mapping = {
    "Male": "boys",
    "Female": "girls"
}

children["who_gender"] = children["gender"].map(
    gender_mapping
)

print("\n--- WHO Weight-for-Age Reference Matching ---")

for _, child in children.iterrows():

    age = child["age_months"]
    gender = child["who_gender"]

    if age <= 60:

        reference = who_2006
        year = "WHO 2006"

        if age < 24:
            source = "0-to-13-weeks" if age < 3 else "0-to-5-years"
        else:
            source = "0-to-5-years"

        selected = reference[
            (reference["gender"] == gender)
            & (reference["Month"] == age)
            & (reference["reference_type"] == "z_scores")
            & (reference["source_file"].str.contains(source))
        ]

    elif age <= 120:

        reference = who_2007
        year = "WHO 2007"

        selected = reference[
            (reference["gender"] == gender)
            & (reference["Month"] == age)
            & (reference["reference_type"] == "z_scores")
        ]

    else:
        print(
            f'{child["child_id"]}: Age={age}, '
            "WHO weight-for-age reference unavailable"
        )
        continue

    print(
        f'{child["child_id"]}: '
        f'Age={age}, '
        f'Gender={gender}, '
        f'Reference={year}, '
        f'Matching rows={len(selected)}'
    )

    if len(selected) == 1:
        print("Source:", selected.iloc[0]["source_file"])
    else:
        print("WARNING: Reference mismatch!")

print("\nWeight reference matching completed!")
