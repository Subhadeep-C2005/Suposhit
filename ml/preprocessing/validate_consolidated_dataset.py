
import pandas as pd
from pathlib import Path

# Dataset path
FILE_PATH = Path(
    "ml/data/processed/consolidated_growth_indicators.csv"
)

# Load dataset
df = pd.read_csv(FILE_PATH)

print("\n" + "=" * 55)
print("       SUPOSHIT DATASET VALIDATION REPORT")
print("=" * 55)

# 1. Dataset information
print("\n1. DATASET INFORMATION")
print("Shape:", df.shape)
print("Columns:", df.columns.tolist())

# 2. Data types
print("\n2. DATA TYPES")
print(df.dtypes)

# 3. Duplicate records
print("\n3. DUPLICATE RECORDS")
print("Duplicate rows:", df.duplicated().sum())
print("Duplicate child IDs:", df["child_id"].duplicated().sum())

# 4. Missing values
print("\n4. MISSING VALUES")
print(df.isnull().sum())

# 5. Check child IDs
print("\n5. CHILD ID VALIDATION")
print("Unique child IDs:", df["child_id"].nunique())
print("Total child records:", len(df))

# 6. Check invalid measurements
print("\n6. MEASUREMENT VALIDATION")

measurement_columns = [
    "height_cm",
    "weight_kg",
    "bmi"
]

for column in measurement_columns:

    if column in df.columns:

        invalid = (df[column].notna() & (df[column] <= 0)).sum()

        print(f"{column}: {invalid} invalid values")

# 7. Check age
print("\n7. AGE VALIDATION")
print("Negative ages:", (df["age_months"] < 0).sum())
print("Missing ages:", df["age_months"].isnull().sum())

# 8. Check gender
print("\n8. GENDER VALIDATION")
print(df["gender"].value_counts(dropna=False))

# 9. Check growth indicators
print("\n9. GROWTH INDICATOR VALIDATION")

indicators = ["HAZ", "WAZ", "BAZ", "WHZ"]

for indicator in indicators:

    print(
        f"{indicator}:",
        df[indicator].notna().sum(),
        "available values"
    )

# 10. Check WHZ age consistency
print("\n10. WHZ AGE CONSISTENCY")

invalid_whz = df[
    (df["age_months"] > 60) & (df["WHZ"].notna())
]

print("Children above 60 months with WHZ:", len(invalid_whz))

# 11. Check WHO references
print("\n11. WHO REFERENCE VALIDATION")

for file in [
    "height_for_age_zscores.csv",
    "weight_for_age_zscores.csv",
    "bmi_for_age_zscores.csv"
]:

    reference_file = Path("ml/data/processed") / file

    reference_df = pd.read_csv(reference_file)

    print(f"\n{file}")
    print(reference_df["who_reference"].value_counts())

# 12. Final summary
print("\n" + "=" * 55)
print("VALIDATION SUMMARY")
print("=" * 55)

checks = {
    "No duplicate child IDs": not df["child_id"].duplicated().any(),
    "No missing child IDs": df["child_id"].notna().all(),
    "No invalid measurements": all(
        (df[col].dropna() > 0).all()
        for col in measurement_columns
        if col in df.columns
    ),
    "No negative ages": (df["age_months"] >= 0).all(),
    "WHZ age consistency": len(invalid_whz) == 0
}

for check, passed in checks.items():

    status = "PASS" if passed else "CHECK"

    print(f"{status}: {check}")

print("\nDataset validation completed!")
print("=" * 55)
