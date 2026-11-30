
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import Literal
import pandas as pd

from ml.training.classify_nutritional_status import (
    classify_haz,
    classify_waz,
    classify_whz,
    classify_baz,
    classify_muac
)

from ml.preprocessing.calculate_haz import calculate_haz
from ml.preprocessing.calculate_waz import calculate_waz
from ml.preprocessing.calculate_whz import calculate_whz
from ml.preprocessing.calculate_baz import calculate_baz, calculate_bmi


app = FastAPI(
    title="SUPOSHIT API",
    description="Child Nutrition and Growth Monitoring API",
    version="1.0.0"
)


class ChildScreeningRequest(BaseModel):
    child_id: str
    age_months: int = Field(ge=0, le=228)

    gender: Literal["boys", "girls"] | None = None

    # Height and measurement details
    height_cm: float | None = Field(default=None, gt=0)
    measurement_type: Literal["length", "standing"] | None = None

    # Weight
    weight_kg: float | None = Field(default=None, gt=0)

    # Optional pre-calculated indicators
    haz: float | None = None
    waz: float | None = None
    whz: float | None = None
    baz: float | None = None

    # MUAC
    muac_cm: float | None = Field(default=None, gt=0)


@app.get("/")
def home():
    return {
        "message": "Welcome to SUPOSHIT API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "project": "SUPOSHIT"
    }


@app.post("/screening")
def screen_child(child: ChildScreeningRequest):

    calculated_haz = child.haz
    calculated_waz = child.waz
    calculated_whz = child.whz
    calculated_baz = child.baz
    calculated_bmi = None

    # Automatic HAZ calculation
    if child.height_cm is not None:

        if child.gender is None:
            raise HTTPException(
                status_code=400,
                detail="Gender is required for automatic HAZ calculation"
            )

        try:
            calculated_haz = calculate_haz(
                age_months=child.age_months,
                gender=child.gender,
                height_cm=child.height_cm,
                measurement_type=child.measurement_type
            )

        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error))

    # Automatic WAZ calculation
    if child.weight_kg is not None:

        if child.gender is None:
            raise HTTPException(
                status_code=400,
                detail="Gender is required for automatic WAZ calculation"
            )

        try:
            calculated_waz = calculate_waz(
                age_months=child.age_months,
                gender=child.gender,
                weight_kg=child.weight_kg
            )

        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error))

    # Automatic WHZ calculation
    if child.weight_kg is not None and child.height_cm is not None:

        if child.gender is None:
            raise HTTPException(
                status_code=400,
                detail="Gender is required for automatic WHZ calculation"
            )

        if child.age_months <= 60:
            try:
                calculated_whz = calculate_whz(
                    age_months=child.age_months,
                    gender=child.gender,
                    weight_kg=child.weight_kg,
                    height_cm=child.height_cm,
                    measurement_type=child.measurement_type
                )

            except ValueError as error:
                raise HTTPException(status_code=400, detail=str(error))
        else:
            calculated_whz = None

    # Automatic BMI and BAZ calculation
    if child.weight_kg is not None and child.height_cm is not None:

        if child.gender is None:
            raise HTTPException(
                status_code=400,
                detail="Gender is required for automatic BAZ calculation"
            )

        try:
            calculated_bmi = calculate_bmi(
                weight_kg=child.weight_kg,
                height_cm=child.height_cm
            )

            calculated_baz = calculate_baz(
                age_months=child.age_months,
                gender=child.gender,
                weight_kg=child.weight_kg,
                height_cm=child.height_cm
            )

        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error))

    # Prepare data for nutritional classification
    row = pd.Series({
        "age_months": child.age_months,
        "HAZ": calculated_haz,
        "WAZ": calculated_waz,
        "WHZ": calculated_whz,
        "BAZ": calculated_baz,
        "muac_cm": child.muac_cm
    })

    return {
        "child_id": child.child_id,

        "calculated_BMI": (
            round(calculated_bmi, 3)
            if calculated_bmi is not None else None
        ),
        "calculated_HAZ": calculated_haz,
        "calculated_WAZ": calculated_waz,
        "calculated_WHZ": calculated_whz,
        "calculated_BAZ": calculated_baz,

        "screening_results": {
            "height_for_age": classify_haz(row),
            "weight_for_age": classify_waz(row),
            "weight_for_height": classify_whz(row),
            "bmi_for_age": classify_baz(row),
            "muac": classify_muac(row)
        },

        "disclaimer": (
            "Screening results only. "
            "Not a medical diagnosis."
        )
    }
