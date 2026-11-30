
from pathlib import Path
import pandas as pd

WHO_DIR = Path("ml/references/who_2007")

for file in sorted(WHO_DIR.rglob("*.xlsx")):

    print("\n" + "=" * 65)
    print("FILE:", file.name)

    try:
        excel = pd.ExcelFile(file)

        print("Sheets:", excel.sheet_names)

        for sheet in excel.sheet_names:
            df = pd.read_excel(file, sheet_name=sheet)

            df.columns = df.columns.astype(str).str.strip()

            print("\nSheet:", sheet)
            print("Shape:", df.shape)
            print("Columns:", df.columns.tolist())
            print("\nFirst 2 rows:")
            print(df.head(2).to_string(index=False))

    except Exception as e:
        print("ERROR:", e)
