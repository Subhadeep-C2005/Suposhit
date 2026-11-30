
import pandas as pd

# Load dataset
df = pd.read_csv("ml/data/synthetic/child_growth_data.csv")

print("Original shape:", df.shape)

# Remove duplicate records
df = df.drop_duplicates()

# Remove rows with missing values
df = df.dropna()

# Remove invalid measurements
df = df[
    (df["age_months"] > 0) &
    (df["height_cm"] > 0) &
    (df["weight_kg"] > 0) &
    (df["muac_cm"] > 0)
]

# Save processed dataset
df.to_csv(
    "ml/data/processed/clean_child_growth_data.csv",
    index=False
)

print("Processed shape:", df.shape)
print("Dataset cleaned successfully!")
print("Saved to ml/data/processed/")
