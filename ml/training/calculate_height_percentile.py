
import pandas as pd
from scipy.stats import norm

# Load HAZ results
input_file = (
    "ml/data/processed/height_for_age_zscores.csv"
)

df = pd.read_csv(input_file)

# Calculate percentile
df["height_for_age_percentile"] = (
    norm.cdf(df["height_for_age_zscore"]) * 100
).round(2)

# Save results
output_file = (
    "ml/data/processed/height_for_age_percentiles.csv"
)

df.to_csv(output_file, index=False)

print("Height-for-age percentile calculation completed!")
print("Saved:", output_file)

print("\nResults:")

print(
    df[
        [
            "child_id",
            "height_for_age_zscore",
            "height_for_age_percentile"
        ]
    ].to_string(index=False)
)
