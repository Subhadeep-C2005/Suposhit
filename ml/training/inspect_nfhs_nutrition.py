
import pandas as pd

path = "ml/data/raw/nfhs/NFHS_5_Factsheets_Data.xls"

df = pd.read_excel(path)

print("Dataset shape:", df.shape)

# Find nutrition-related columns
keywords = ["stunted", "wasted", "underweight", "overweight", "anaemic"]

nutrition_columns = []

for col in df.columns:
    if any(word in str(col).lower() for word in keywords):
        nutrition_columns.append(col)

print("\nNUTRITION INDICATORS:")
for col in nutrition_columns:
    print(repr(col))

# Inspect geographical columns
print("\nFIRST THREE COLUMNS:")
print(df.iloc[:, :3].head(5).to_string(index=False))

# Find Odisha records
first_column = df.columns[0]
odisha = df[
    df[first_column].astype(str).str.contains("Odisha", case=False, na=False)
]

print("\nODISHA NUTRITION DATA:")
if not odisha.empty:
    print(
        odisha.iloc[:, :3]
        .join(odisha[nutrition_columns])
        .to_string(index=False)
    )
else:
    print("Odisha not found. Check the first column.")
