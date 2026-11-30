
import pandas as pd

# 1. Load child data
children = pd.read_csv(
    "ml/data/processed/child_growth_with_bmi.csv"
)

# 2. Load WHO references
who_2006 = pd.read_csv(
    "ml/data/processed/who/separated/bmi_for_age_z_scores.csv"
)

who_2007 = pd.read_csv(
    "ml/data/processed/who_2007/bmi_for_age.csv"
)

# 3. Normalize gender
gender_mapping = {
    "Male": "boys",
    "Female": "girls"
}

children["who_gender"] = children["gender"].map(
    gender_mapping
)

print("\n--- WHO BMI Reference Matching ---")

# 4. Match correct reference
for _, child in children.iterrows():

    age = child["age_months"]
    gender = child["who_gender"]

    if age <= 60:

        reference = who_2006
        year = "WHO 2006"

        # Resolve the 24-month overlap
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
        year = "WHO 2007"

        selected = reference[
            (reference["gender"] == gender)
            & (reference["Month"] == age)
            & (reference["reference_type"] == "z_scores")
        ]

    print(
        f'{child["child_id"]}: '
        f'Age={age}, '
        f'Gender={gender}, '
        f'Reference={year}, '
        f'Matching rows={len(selected)}'
    )

    if len(selected) != 1:
        print("WARNING: Expected exactly one reference row!")

    else:
        print(
            "Source:",
            selected.iloc[0]["source_file"]
        )

print("\nReference matching completed!")
