
import pandas as pd

path = "ml/data/raw/fit_database_anthropometric_all.tsv"

df = pd.read_csv(path, sep="\t", low_memory=False)

print("\n========== DATASET OVERVIEW ==========")
print("Shape:", df.shape)

print("\n========== COLUMN NAMES ==========")
print(df.columns.tolist())

print("\n========== DATA TYPES ==========")
print(df.dtypes)

print("\n========== MISSING VALUES ==========")
print(df.isnull().sum())

print("\n========== FIRST 5 RECORDS ==========")
print(df.head().to_string())

print("\n========== DATASET SUMMARY ==========")
print(df.describe(include="all").to_string())
