
from pathlib import Path
import pandas as pd

folder = Path("ml/data/processed/who/separated")

for file in sorted(folder.glob("*_z_scores.csv")):
    df = pd.read_csv(file)

    print("\n" + "=" * 60)
    print("FILE:", file.name)
    print("Shape:", df.shape)
    print("Columns:", df.columns.tolist())
    print("\nFirst 2 rows:")
    print(df.head(2).to_string(index=False))
