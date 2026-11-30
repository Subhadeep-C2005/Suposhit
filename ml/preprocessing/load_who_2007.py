
from pathlib import Path
import pandas as pd

WHO_DIR = Path("ml/references/who_2007")
OUTPUT_DIR = Path("ml/data/processed/who_2007")

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

indicators = [
    "height_for_age",
    "weight_for_age",
    "bmi_for_age"
]

for indicator in indicators:

    indicator_dir = WHO_DIR / indicator
    all_data = []

    for file in indicator_dir.rglob("*.xlsx"):

        df = pd.read_excel(file)

        df.columns = df.columns.astype(str).str.strip()

        # Get gender and reference type from folders
        gender = file.parent.parent.name
        reference_type = file.parent.name

        df["indicator"] = indicator
        df["gender"] = gender
        df["reference_type"] = reference_type
        df["source_file"] = file.name

        all_data.append(df)

    if all_data:

        combined = pd.concat(all_data, ignore_index=True)

        output_file = OUTPUT_DIR / f"{indicator}.csv"

        combined.to_csv(output_file, index=False)

        print(f"Saved: {output_file}")
        print("Rows:", len(combined))
