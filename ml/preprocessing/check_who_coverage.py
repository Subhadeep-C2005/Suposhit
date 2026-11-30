
from pathlib import Path
import pandas as pd

folder = Path("ml/data/processed/who/separated")

for file in sorted(folder.glob("*_z_scores.csv")):
    df = pd.read_csv(file)

    print("\n" + "=" * 55)
    print(file.name)

    print("\nRows by source file:")
    print(df.groupby("source_file").size().to_string())

    for column in ["Week", "Month", "Length", "Height"]:
        if column in df.columns:
            values = df[column].dropna()

            if not values.empty:
                print(
                    f"{column}: "
                    f"{values.min()} to {values.max()}"
                )
