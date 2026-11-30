
import pandas as pd

path = "ml/data/raw/fit_database_anthropometric_all.tsv"
df = pd.read_csv(path, sep="\t", low_memory=False)

# Convert comma-decimal strings into numeric values
for col in ["age", "BMI", "WHO.z-score"]:
    df[col + "_numeric"] = pd.to_numeric(
        df[col].astype("string").str.replace(",", ".", regex=False),
        errors="coerce"
    )

print("\n========== RECORD COUNTS ==========")
print("Total records:", len(df))
print("Unique child IDs:", df["ID"].nunique())
print("Repeated measurement records:", df["ID"].duplicated().sum())

print("\n========== AGE INFORMATION ==========")
print("Age range (years):")
print(df["age_numeric"].agg(["min", "max"]))
print("\nAge-bin distribution:")
print(df["agebin"].value_counts().sort_index())

print("\n========== GENDER DISTRIBUTION ==========")
print(df["gender"].value_counts(dropna=False))

print("\n========== NUTRITIONAL CATEGORIES ==========")
print(df["WHO.z-category"].value_counts(dropna=False))

print("\n========== NUMERIC CONVERSION ==========")
print(df[["age_numeric", "BMI_numeric", "WHO.z-score_numeric"]].describe())

print("\n========== MISSING VALUE PERCENTAGES ==========")
print((df.isnull().mean() * 100).round(2))

print("\n========== DUPLICATE ROWS ==========")
print("Exact duplicate rows:", df.duplicated().sum())

print("\n========== MEASUREMENT DATE RANGE ==========")
dates = pd.to_datetime(
    df["measurement.date"],
    format="%Y.%m.%d",
    errors="coerce"
)
print("Earliest:", dates.min())
print("Latest:", dates.max())
print("Invalid dates:", dates.isna().sum())
