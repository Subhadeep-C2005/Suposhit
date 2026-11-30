
import pandas as pd
from pathlib import Path

# --------------------------------------------------
# SUPOSHIT - WHO Nutritional Status Classification
# Screening classifications only, not medical diagnoses
# --------------------------------------------------

DATA_DIR = Path("ml/data/processed")

INPUT_FILE = DATA_DIR / "consolidated_growth_indicators.csv"
OUTPUT_FILE = DATA_DIR / "classified_growth_status.csv"


# --------------------------------------------------
# COMMON LOW Z-SCORE CLASSIFICATION
# --------------------------------------------------

def classify_low_zscore(
    value,
    normal_label,
    moderate_label,
    severe_label
):

    if pd.isna(value):
        return "Not available"

    if value < -3:
        return severe_label

    elif value < -2:
        return moderate_label

    else:
        return normal_label


# --------------------------------------------------
# 1. HEIGHT-FOR-AGE (HAZ)
# WHO 2006: 0-60 months
# WHO 2007: 61-228 months
# --------------------------------------------------

def classify_haz(row):

    age = row["age_months"]
    haz = row["HAZ"]

    if age < 0 or age > 228:
        return "Outside reference age range"

    return classify_low_zscore(
        haz,
        "Normal height-for-age",
        "Moderately stunted",
        "Severely stunted"
    )


# --------------------------------------------------
# 2. WEIGHT-FOR-AGE (WAZ)
# WHO 2006: 0-60 months
# WHO 2007: 61-120 months
# --------------------------------------------------

def classify_waz(row):

    age = row["age_months"]
    waz = row["WAZ"]

    if age < 0 or age > 120:
        return "Outside reference age range"

    return classify_low_zscore(
        waz,
        "Normal weight-for-age",
        "Moderately underweight",
        "Severely underweight"
    )


# --------------------------------------------------
# 3. WEIGHT-FOR-HEIGHT (WHZ)
# WHO 2006: up to 60 months
# --------------------------------------------------

def classify_whz(row):

    age = row["age_months"]
    whz = row["WHZ"]

    if age < 0 or age > 60:
        return "Not applicable - outside reference age range"

    if pd.isna(whz):
        return "Not available"

    if whz < -3:
        return "Severely wasted"

    elif whz < -2:
        return "Moderately wasted"

    elif whz > 3:
        return "Obese"

    elif whz > 2:
        return "Overweight"

    elif whz > 1:
        return "Possible risk of overweight"

    else:
        return "Normal weight-for-height"


# --------------------------------------------------
# 4. BMI-FOR-AGE (BAZ)
# Under 5: not used in this screening classification
# 5-19 years: WHO 2007
# --------------------------------------------------

def classify_baz(row):

    age = row["age_months"]
    baz = row["BAZ"]

    if age < 0 or age > 228:
        return "Outside reference age range"

    if age <= 60:
        return "Not used for this screening classification"

    if pd.isna(baz):
        return "Not available"

    if baz < -3:
        return "Severely thin"

    elif baz < -2:
        return "Thin"

    elif baz > 2:
        return "Obese"

    elif baz > 1:
        return "Overweight"

    else:
        return "Normal BMI-for-age"


# --------------------------------------------------
# 5. MUAC SCREENING
# Age: 6-59 months
# Input unit: centimetres
# WHO cut-offs: millimetres
# --------------------------------------------------

def classify_muac(row):

    age = row["age_months"]
    muac_cm = row["muac_cm"]

    if age < 6 or age > 59:
        return "Not applicable - age outside MUAC range"

    if pd.isna(muac_cm):
        return "Not available"

    muac_mm = muac_cm * 10

    if muac_mm < 115:
        return "Severe acute malnutrition screening threshold"

    elif muac_mm < 125:
        return "Moderate acute malnutrition screening threshold"

    else:
        return "No low-MUAC threshold detected"


# --------------------------------------------------
# MAIN FUNCTION
# --------------------------------------------------

def main():

    # Load dataset
    df = pd.read_csv(INPUT_FILE)

    # Apply classifications
    df["HAZ_status"] = df.apply(classify_haz, axis=1)
    df["WAZ_status"] = df.apply(classify_waz, axis=1)
    df["WHZ_status"] = df.apply(classify_whz, axis=1)
    df["BAZ_status"] = df.apply(classify_baz, axis=1)
    df["MUAC_status"] = df.apply(classify_muac, axis=1)

    # Display report
    print("\n" + "=" * 75)
    print("       SUPOSHIT NUTRITIONAL CLASSIFICATION REPORT")
    print("=" * 75)

    columns = [
        "child_id",
        "age_months",
        "HAZ_status",
        "WAZ_status",
        "WHZ_status",
        "BAZ_status",
        "MUAC_status"
    ]

    print(df[columns].to_string(index=False))

    # Save classified dataset
    df.to_csv(OUTPUT_FILE, index=False)

    print("\n" + "=" * 75)
    print("Classification completed!")
    print("Saved file:", OUTPUT_FILE)
    print("Total records:", len(df))
    print("=" * 75)


# --------------------------------------------------
# EXECUTE ONLY WHEN RUN DIRECTLY
# --------------------------------------------------

if __name__ == "__main__":
    main()
