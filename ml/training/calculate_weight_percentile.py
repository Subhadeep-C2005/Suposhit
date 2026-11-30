
import pandas as pd
from scipy.stats import norm

# Load WAZ results
input_file = (
    "ml/data/processed/weight_for_age_zscores.csv"
)

df = pd.read_csv(input_file)

# Calculate percentile
df["weight_for_age_percentile"] = (
    norm.cdf(df["weight_for_age_zscore"]) * 100
).round(2)

# Save results
output_file = (
    "ml/data/processed/weight_for_age_percentiles.csv"
)

df.to_csv(output_file, index=False)

print("Weight-for-age percentile calculation completed!")
print("Saved:", output_file)

print("\nResults:")

print(
    df[
        [
            "child_id",
            "weight_for_age_zscore",
            "weight_for_age_percentile"
        ]
    ].to_string(index=False)
)
