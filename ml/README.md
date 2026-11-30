
# SUPOSHIT – Machine Learning & Data Processing

## 1. Project Overview

SUPOSHIT is a child nutrition and growth monitoring project.

The ML and data-processing module prepares anthropometric measurements, calculates growth indicators using WHO reference standards, and performs nutritional risk classification.

The current implementation focuses on data preparation, validation, and rule-based classification. It is not yet a clinically validated machine learning model.

## 2. Project Structure

```text
ml/
├── data/
│   ├── synthetic/
│   ├── raw/
│   └── processed/
├── references/
│   ├── who/
│   └── who_2007/
├── preprocessing/
└── training/
```

- `data/synthetic/`: Fictional sample data for testing.
- `data/raw/`: Original downloaded datasets.
- `data/processed/`: Cleaned and calculated datasets.
- `references/`: WHO growth reference files.
- `preprocessing/`: Data cleaning, reference loading, validation, and preparation scripts.
- `training/`: Growth indicator calculations, classification, and dataset inspection scripts.

## 3. Data Sources

### A. Synthetic Child Growth Dataset

File: `data/synthetic/child_growth_data.csv`

Contains 10 fictional child records used to test the processing pipeline.

Fields include:
- Child ID
- Age in months
- Gender
- Height
- Weight
- MUAC

These records are illustrative only and must not be treated as real clinical observations.

### B. WHO Child Growth Standards – 2006

Reference standards for children from birth to 5 years.

Indicators:
- HAZ: Height-for-age Z-score
- WAZ: Weight-for-age Z-score
- WHZ: Weight-for-height/length Z-score
- BAZ: BMI-for-age Z-score

### C. WHO Growth Reference – 2007

Reference data for school-age children and adolescents aged 5–19 years.

Indicators currently prepared:
- Height-for-age
- Weight-for-age (available only up to 10 years)
- BMI-for-age

### D. NFHS-5 Factsheet – India (2019–2021)

An aggregate dataset containing state-wise and area-wise nutrition statistics.

Prepared indicators:
- Stunting
- Wasting
- Severe wasting
- Underweight
- Overweight
- Child anaemia

Processed output:

`data/processed/nfhs/nfhs5_nutrition_summary.csv`

This dataset supports population-level comparisons and dashboard visualizations. It does not contain individual child records and must not be used to train an individual-child prediction model.

### E. Hungarian Anthropometric Research Dataset

Contains school-age measurements from approximately 6–18 years.

It is intended for separate exploratory analysis. It is not representative of Indian children under five and must not be treated as a substitute for Indian child health data.

## 4. Data Processing Pipeline

1. Load the available datasets.
2. Inspect columns, data types, missing values, and duplicates.
3. Clean the synthetic dataset.
4. Load and consolidate WHO reference tables.
5. Separate WHO Z-score and percentile reference data.
6. Calculate BMI.
7. Calculate growth indicators using the relevant age and gender references.
8. Merge the calculated indicators.
9. Validate the consolidated dataset.
10. Apply rule-based nutritional screening classifications.

## 5. Growth Indicators

| Indicator | Meaning |
|---|---|
| HAZ | Height-for-age |
| WAZ | Weight-for-age |
| WHZ | Weight-for-height/length |
| BAZ | BMI-for-age |
| MUAC | Mid-upper arm circumference |

WHO reference selection depends on age, gender, and measurement type.

WHO 2006 references are used for the applicable under-five age ranges. WHO 2007 references are used for applicable older age ranges.

WHZ is not applicable to the 5–19-year WHO reference range.

## 6. Nutritional Classification

The current classification module is:

`training/classify_nutritional_status.py`

It applies indicator-specific thresholds to identify nutritional risk categories.

The module includes:
- Height-for-age classification
- Weight-for-age classification
- Weight-for-height classification
- BMI-for-age classification
- MUAC screening thresholds

These are screening rules, not medical diagnoses. Age-specific WHO guidance must be followed when interpreting results.

## 7. Testing

Run the classification tests from the project root:

```bash
python3 ml/training/test_classification.py
```

Run dataset validation:

```bash
python3 ml/preprocessing/validate_consolidated_dataset.py
```

Run NFHS summary preparation:

```bash
python3 ml/training/prepare_nfhs_nutrition.py
```

## 8. Important Limitations

- Synthetic data is only for pipeline testing.
- NFHS-5 factsheet data is aggregated, not individual-level.
- The Hungarian dataset represents a different population and age range.
- WHO reference calculations and classification rules require validation against official WHO methods and appropriate clinical review.
- The current project does not have sufficient independent, representative, labelled Indian child-level data to claim a reliable trained ML prediction model.
- Missing or inapplicable indicators must not automatically be interpreted as normal.

## 9. Data Privacy and Licensing

Raw datasets and WHO reference files are maintained separately from the source code.

Before redistributing any dataset, verify its licence and terms of use.

DHS/NFHS microdata must only be used according to the applicable DHS data-use conditions. Individual-level restricted records must not be uploaded to public repositories.

Never commit `.env` files, credentials, or private data.

## 10. Future Work

- Obtain authorized Indian child-level anthropometric data.
- Validate growth indicator calculations against official WHO software or reference outputs.
- Develop and validate a suitable prediction model when sufficient independent labelled data is available.
- Integrate the processing pipeline with the backend API.
- Build dashboard visualizations for growth monitoring.
