
import pandas as pd

# Load child data
children = pd.read_csv(
    "ml/data/processed/child_growth_with_bmi.csv"
)

# Load WHO 2006 reference
who_whz = pd.read_csv(
    "ml/data/processed/who/separated/weight_for_height_z_scores.csv"
)

print("\n--- WHO Weight-for-Height Reference Inspection ---")

print("\nAvailable columns:")
print(who_whz.columns.tolist())

print("\nAvailable source files:")
print(who_whz["source_file"].unique())

print("\nReference measurement ranges:")

for source, group in who_whz.groupby("source_file"):

    measurement_column = (
        "Length" if "wfl" in source.lower()
        else "Height"
    )

    if measurement_column in group.columns:
        print(
            source,
            "Min:",
            group[measurement_column].min(),
            "Max:",
            group[measurement_column].max()
        )

print("\n--- Child Measurements ---")

for _, child in children.iterrows():

    age = child["age_months"]

    if age < 24:
        reference_type = "Length-for-weight"
    elif age <= 60:
        reference_type = "Height-for-weight"
    else:
        reference_type = "Not available in WHO 2006 WHZ"

    print(
        f'{child["child_id"]}: '
        f'Age={age}, '
        f'Weight={child["weight_kg"]} kg, '
        f'Height={child["height_cm"]} cm, '
        f'Reference={reference_type}'
    )

print("\nInspection completed!")
