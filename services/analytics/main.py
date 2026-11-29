from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="EduSphere Analytics", version="1.0.0")


class LearnerProgress(BaseModel):
    learner_id: str
    completed_lessons: int = Field(ge=0)
    total_lessons: int = Field(gt=0)
    average_score: float = Field(ge=0, le=100)
    days_since_activity: int = Field(ge=0)


class AnalyticsResponse(BaseModel):
    completion_rate: float
    at_risk: bool
    status: str
    transparent_rules: list[str]


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/analytics/learner-progress", response_model=AnalyticsResponse)
def learner_progress(value: LearnerProgress) -> AnalyticsResponse:
    completion = round(value.completed_lessons / value.total_lessons * 100, 2)
    at_risk = completion < 50 and value.days_since_activity >= 14
    status = "at_risk" if at_risk else ("completed" if completion == 100 else "on_track")
    return AnalyticsResponse(
        completion_rate=completion,
        at_risk=at_risk,
        status=status,
        transparent_rules=[
            "completion = completed lessons / total lessons",
            "at_risk = completion below 50% and no activity for at least 14 days",
        ],
    )
