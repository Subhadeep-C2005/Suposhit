
from pathlib import Path
import pandas as pd

WHO_DIR = Path("ml/data/processed/who")

for file in WHO_DIR.glob("*.csv"):
    print("\n" + "=" * 50)
    print("FILE:", file.name)

    df = pd.read_csv(file)

    print("Shape:", df.shape)
    print("Columns:", df.columns.tolist())
    print("\nFirst 3 rows:")
    print(df.head(3).to_string(index=False))

    print("\nMissing values:")
    print(df.isnull().sum().to_string())
