
import pandas as pd
from pathlib import Path

# --------------------------------------------------
# SUPOSHIT - TRAINING DATA INSPECTION
# --------------------------------------------------

PROJECT_DIR = Path("ml/data")

# Find all CSV files
csv_files = list(PROJECT_DIR.rglob("*.csv"))

print("\n" + "=" * 70)
print("       SUPOSHIT ML TRAINING DATA INSPECTION")
print("=" * 70)

if not csv_files:
    print("No CSV files found!")
    exit()

print(f"\nTotal CSV files found: {len(csv_files)}")


# --------------------------------------------------
# INSPECT EACH CSV FILE
# --------------------------------------------------

for file in sorted(csv_files):

    print("\n" + "-" * 70)
    print("FILE:", file)
    print("-" * 70)

    try:
        df = pd.read_csv(file)

        # Basic information
        print("\nShape:", df.shape)
        print("Rows:", len(df))
        print("Columns:", df.columns.tolist())

        # Data types
        print("\nData Types:")
        print(df.dtypes)

        # Missing values
        print("\nMissing Values:")
        print(df.isnull().sum())

        # Duplicate records
        print("\nDuplicate Rows:", df.duplicated().sum())

        # Preview
        print("\nFirst 5 Rows:")
        print(df.head().to_string(index=False))

        # Identify possible child datasets
        child_columns = {
            "child_id",
            "age_months",
            "gender",
            "height_cm",
            "weight_kg"
        }

        if child_columns.issubset(df.columns):

            print("\nDATASET TYPE: Child growth dataset")

            if "HAZ" in df.columns or "WAZ" in df.columns:
                print("Contains WHO growth indicators.")

            if "HAZ_status" in df.columns:
                print("Contains nutritional classification labels.")

        else:
            print("\nDATASET TYPE: Reference or other dataset")

    except Exception as error:
        print("ERROR:", error)


print("\n" + "=" * 70)
print("DATASET INSPECTION COMPLETED!")
print("=" * 70)
