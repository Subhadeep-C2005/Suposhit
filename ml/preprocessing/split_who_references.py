
from pathlib import Path
import pandas as pd

INPUT_DIR = Path("ml/data/processed/who")
OUTPUT_DIR = Path("ml/data/processed/who/separated")

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

indicators = [
    "height_for_age",
    "weight_for_age",
    "weight_for_height",
    "bmi_for_age"
]

for indicator in indicators:

    file = INPUT_DIR / f"{indicator}.csv"
    df = pd.read_csv(file)

    for reference_type in ["z_scores", "percentiles"]:

        separated = df[
            df["reference_type"] == reference_type
        ].copy()

        output_file = (
            OUTPUT_DIR /
            f"{indicator}_{reference_type}.csv"
        )

        separated.to_csv(output_file, index=False)

        print(
            f"Saved: {output_file} | "
            f"Rows: {len(separated)}"
        )
