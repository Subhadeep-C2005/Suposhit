
import pandas as pd

# Load the synthetic dataset
file_path = "ml/data/synthetic/child_growth_data.csv"

df = pd.read_csv(file_path)

# Display dataset
print("\n--- CHILD GROWTH DATASET ---")
print(df)

# Dataset information
print("\n--- DATASET INFORMATION ---")
print(df.info())

# Check missing values
print("\n--- MISSING VALUES ---")
print(df.isnull().sum())

# Statistical summary
print("\n--- STATISTICAL SUMMARY ---")
print(df.describe())

# Dataset dimensions
print("\nDataset shape:", df.shape)
