
import pandas as pd

# 1. Inspect NFHS dataset
print("\n========== NFHS DATASET ==========")

nfhs_path = "ml/data/raw/nfhs/NFHS_5_Factsheets_Data.xls"

try:
    nfhs = pd.read_excel(nfhs_path)

    print("Shape:", nfhs.shape)
    print("Sheets and columns:")
    print(nfhs.columns.tolist())
    print("\nFirst 5 rows:")
    print(nfhs.head().to_string())

except Exception as e:
    print("NFHS reading error:", e)

# 2. Inspect anthropometric dataset
print("\n========== ANTHROPOMETRIC DATASET ==========")

fit_path = "ml/data/raw/anthropometric/fit_database_anthropometric_all.tsv"

fit = pd.read_csv(fit_path, sep="\t", low_memory=False)

print("Shape:", fit.shape)
print("Columns:", fit.columns.tolist())
print("\nUnique children:", fit["ID"].nunique())
print("\nAge range:", fit["agebin"].min(), "-", fit["agebin"].max())
print("\nMissing values:")
print(fit.isnull().sum())
