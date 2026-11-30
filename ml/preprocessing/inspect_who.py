
from pathlib import Path
import pandas as pd

WHO_DIR = Path("ml/references/who")

for file in sorted(WHO_DIR.rglob("*.xlsx")):
    print("\n" + "=" * 60)
    print("FILE:", file.name)

    try:
        workbook = pd.ExcelFile(file)

        for sheet in workbook.sheet_names:
            df = pd.read_excel(file, sheet_name=sheet)

            print("\nSHEET:", sheet)
            print("COLUMNS:", df.columns.tolist())
            print(df.head(5).to_string(index=False))

    except Exception as error:
        print("ERROR:", error)
