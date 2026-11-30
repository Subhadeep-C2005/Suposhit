
from fastapi import FastAPI
from pydantic import BaseModel, Field
import pandas as pd

from ml.training.classify_nutritional_status import (
    classify_haz,
    classify_waz,
    classify_whz,
    classify_baz,
    classify_muac
)

app = FastAPI(
    title="SUPOSHIT API",
    description="Child Nutrition and Growth Monitoring API",
    version="1.0.0"
)


class ChildScreeningRequest(BaseModel):
    child_id: str
    age_months: int = Field(ge=0, le=228)
    haz: float | None = None
    waz: float | None = None
    whz: float | None = None
    baz: float | None = None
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

    row = pd.Series({
        "age_months": child.age_months,
        "HAZ": child.haz,
        "WAZ": child.waz,
        "WHZ": child.whz,
        "BAZ": child.baz,
        "muac_cm": child.muac_cm
    })

    return {
        "child_id": child.child_id,
        "screening_results": {
            "height_for_age": classify_haz(row),
            "weight_for_age": classify_waz(row),
            "weight_for_height": classify_whz(row),
            "bmi_for_age": classify_baz(row),
            "muac": classify_muac(row)
        },
        "disclaimer": "Screening results only. Not a medical diagnosis."
    }
