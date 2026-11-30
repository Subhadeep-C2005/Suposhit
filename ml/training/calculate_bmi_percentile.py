
import pandas as pd
from scipy.stats import norm

# Load BMI Z-score results
input_file = (
    "ml/data/processed/bmi_for_age_zscores.csv"
)

df = pd.read_csv(input_file)

# Calculate percentile
df["bmi_for_age_percentile"] = (
    norm.cdf(df["bmi_for_age_zscore"]) * 100
).round(2)

# Save results
output_file = (
    "ml/data/processed/bmi_for_age_percentiles.csv"
)

df.to_csv(output_file, index=False)

print("BMI percentile calculation completed!")
print("Saved:", output_file)

print("\nResults:")
print(
    df[
        [
            "child_id",
            "bmi_for_age_zscore",
            "bmi_for_age_percentile"
        ]
    ].to_string(index=False)
)
