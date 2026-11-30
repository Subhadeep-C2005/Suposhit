import pandas as pd
from pathlib import Path

DATA_DIR = Path("ml/data/processed")

files = [
    "height_for_age_zscores.csv",
    "weight_for_age_zscores.csv",
    "bmi_for_age_zscores.csv",
    "weight_for_height_zscores.csv"
]

for file in files:

    df = pd.read_csv(DATA_DIR / file)

    print("\nFile:", file)
    print("Columns:", df.columns.tolist())

    print("\nFirst 2 rows:")
    print(df.head(2).to_string(index=False))