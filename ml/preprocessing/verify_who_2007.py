
from pathlib import Path
import pandas as pd

folder = Path("ml/data/processed/who_2007")

for file in sorted(folder.glob("*.csv")):

    df = pd.read_csv(file)

    print("\n" + "=" * 55)
    print("FILE:", file.name)
    print("Shape:", df.shape)

    print("\nRows by gender and reference type:")
    print(
        df.groupby(
            ["gender", "reference_type"]
        ).size().to_string()
    )

    print("\nAge coverage by gender and reference type:")
    print(
        df.groupby(
            ["gender", "reference_type"]
        )["Month"].agg(["min", "max"]).to_string()
    )

    print("\nColumns:")
    print(df.columns.tolist())
