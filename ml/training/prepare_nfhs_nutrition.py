
import pandas as pd
from pathlib import Path

input_path = "ml/data/raw/nfhs/NFHS_5_Factsheets_Data.xls"
output_dir = Path("ml/data/processed/nfhs")
output_dir.mkdir(parents=True, exist_ok=True)

df = pd.read_excel(input_path)
df.columns = df.columns.astype(str).str.strip()

# Select the relevant columns by their actual headers
indicator_keywords = {
    "stunting": "stunted (height-for-age)",
    "wasting": "wasted (weight-for-height)",
    "severe_wasting": "severely wasted",
    "underweight": "underweight (weight-for-age)",
    "overweight": "overweight (weight-for-height)",
    "child_anemia": "Children age 6-59 months who are anaemic"
}

selected = {
    "state": "States/UTs",
    "area": "Area"
}

for new_name, keyword in indicator_keywords.items():
    matches = [
        col for col in df.columns
        if keyword.lower() in col.lower()
    ]

    if not matches:
        raise ValueError(f"Column not found: {keyword}")

    selected[new_name] = matches[0]

result = df[list(selected.values())].copy()
result.columns = list(selected.keys())

# Convert indicator values to numeric
for col in indicator_keywords:
    result[col] = pd.to_numeric(
        result[col].replace("*", pd.NA),
        errors="coerce"
    )

# Check that percentages are valid
for col in indicator_keywords:
    invalid = result[col].notna() & (
        (result[col] < 0) | (result[col] > 100)
    )
    print(f"{col}: invalid percentage values = {invalid.sum()}")

# Save clean dataset
output_path = output_dir / "nfhs5_nutrition_summary.csv"
result.to_csv(output_path, index=False)

print("\nSaved:", output_path)
print("Shape:", result.shape)
print("\nFirst 10 rows:")
print(result.head(10).to_string(index=False))

print("\nOdisha records:")
print(
    result[result["state"].str.contains(
        "Odisha", case=False, na=False
    )].to_string(index=False)
)
