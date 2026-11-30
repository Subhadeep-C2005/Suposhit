
from pathlib import Path
import pandas as pd

INPUT_FILE = Path(
    "ml/data/processed/clean_child_growth_data.csv"
)

OUTPUT_DIR = Path("ml/data/processed")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

df = pd.read_csv(INPUT_FILE)

# Convert height from cm to metres
height_m = df["height_cm"] / 100

# Calculate BMI
df["bmi"] = df["weight_kg"] / (height_m ** 2)

# Round BMI to two decimal places
df["bmi"] = df["bmi"].round(2)

output_file = OUTPUT_DIR / "child_growth_with_bmi.csv"

df.to_csv(output_file, index=False)

print("BMI calculation completed!")
print("Saved:", output_file)

print("\nChild records with BMI:")
print(
    df[
        [
            "child_id",
            "age_months",
            "gender",
            "height_cm",
            "weight_kg",
            "bmi"
        ]
    ].to_string(index=False)
)
