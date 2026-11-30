
import pandas as pd

# Load the existing processed dataset
input_file = "ml/data/processed/child_growth_with_bmi.csv"

df = pd.read_csv(input_file)

# Assign measurement type based on age
# These are assumptions for our synthetic test data.
df["measurement_type"] = df["age_months"].apply(
    lambda age: "length" if age < 24 else "height"
)

# Save as a new file
output_file = (
    "ml/data/processed/child_growth_with_measurement_type.csv"
)

df.to_csv(output_file, index=False)

# Display results
print("\n--- Measurement Type Assignment ---")

print(
    df[
        [
            "child_id",
            "age_months",
            "height_cm",
            "measurement_type"
        ]
    ].to_string(index=False)
)

print("\nSaved successfully:", output_file)
