import pandas as pd

file_path = (
    "ml/data/processed/who/separated/"
    "weight_for_height_z_scores.csv"
)

df = pd.read_csv(file_path)

print("\n--- WHO WHZ Reference Table Structure ---")

for source, group in df.groupby("source_file"):

    print("\nSource:", source)

    measurement_column = (
        "Length" if "wfl" in source.lower()
        else "Height"
    )

    print("Measurement column:", measurement_column)

    print("First 5 measurement values:")
    print(group[measurement_column].head().tolist())

    print("Available reference columns:")
    print(group.columns.tolist())

    print("First 3 rows:")
    print(group.head(3).to_string(index=False))

print("\nInspection completed!")