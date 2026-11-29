from fastapi.testclient import TestClient
from main import app


client = TestClient(app)


def test_health():
    assert client.get("/health").json() == {"status": "ok"}


def test_at_risk_rule():
    response = client.post("/analytics/learner-progress", json={
        "learner_id": "learner-1",
        "completed_lessons": 4,
        "total_lessons": 20,
        "average_score": 60,
        "days_since_activity": 14,
    })
    assert response.status_code == 200
    body = response.json()
    assert body["completion_rate"] == 20.0
    assert body["at_risk"] is True
