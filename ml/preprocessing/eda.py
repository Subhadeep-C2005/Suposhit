
import pandas as pd
import matplotlib.pyplot as plt

# Load processed dataset
df = pd.read_csv(
    "ml/data/processed/clean_child_growth_data.csv"
)

# Display basic information
print("\n--- DATASET OVERVIEW ---")
print("Total records:", len(df))
print("\nColumns:")
print(df.columns.tolist())

print("\n--- AVERAGE MEASUREMENTS ---")
print(df[["age_months", "height_cm", "weight_kg", "muac_cm"]].mean())

# Plot age vs height
plt.figure(figsize=(8, 5))
plt.scatter(df["age_months"], df["height_cm"])
plt.xlabel("Age (Months)")
plt.ylabel("Height (cm)")
plt.title("Age vs Height")
plt.grid(True)
plt.savefig("ml/data/processed/age_vs_height.png")
plt.show()

# Plot age vs weight
plt.figure(figsize=(8, 5))
plt.scatter(df["age_months"], df["weight_kg"])
plt.xlabel("Age (Months)")
plt.ylabel("Weight (kg)")
plt.title("Age vs Weight")
plt.grid(True)
plt.savefig("ml/data/processed/age_vs_weight.png")
plt.show()

print("\nEDA completed successfully!")
