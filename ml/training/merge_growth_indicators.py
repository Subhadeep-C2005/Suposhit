
import pandas as pd
from pathlib import Path

DATA_DIR = Path("ml/data/processed")

# Load all four datasets
haz = pd.read_csv(DATA_DIR / "height_for_age_zscores.csv")
waz = pd.read_csv(DATA_DIR / "weight_for_age_zscores.csv")
baz = pd.read_csv(DATA_DIR / "bmi_for_age_zscores.csv")
whz = pd.read_csv(DATA_DIR / "weight_for_height_zscores.csv")

# Select and rename columns
haz = haz[["child_id", "height_for_age_zscore"]].rename(
    columns={"height_for_age_zscore": "HAZ"}
)

waz = waz[["child_id", "weight_for_age_zscore"]].rename(
    columns={"weight_for_age_zscore": "WAZ"}
)

baz = baz[["child_id", "bmi_for_age_zscore"]].rename(
    columns={"bmi_for_age_zscore": "BAZ"}
)

whz = whz[["child_id", "WHZ"]]

# Merge all indicators
merged = haz.merge(waz, on="child_id", how="outer")
merged = merged.merge(baz, on="child_id", how="outer")
merged = merged.merge(whz, on="child_id", how="outer")

# Load original child information
children = pd.read_csv(
    DATA_DIR / "child_growth_with_measurement_type.csv"
)

# Merge child details with growth indicators
final_df = children.merge(
    merged,
    on="child_id",
    how="left",
    validate="one_to_one"
)

# Save final dataset
output_file = DATA_DIR / "consolidated_growth_indicators.csv"

final_df.to_csv(output_file, index=False)

# Display results
print("\n--- Consolidated Growth Indicators ---")

print(
    final_df[
        ["child_id", "age_months", "gender", "HAZ", "WAZ", "BAZ", "WHZ"]
    ].to_string(index=False)
)

print("\nDataset shape:", final_df.shape)

print("\nMissing values:")
print(final_df[["HAZ", "WAZ", "BAZ", "WHZ"]].isnull().sum())

print("\nSaved successfully:", output_file)
