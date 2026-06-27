import os
import uuid
from datetime import datetime, timedelta, date
from typing import List, Dict, Optional
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from database import get_collection
from auth import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_user,
)
from models import (
    UserRegister,
    UserLogin,
    Token,
    DailyCheckInRequest,
    TextAnalysisRequest,
    FaceAnalysisRequest,
    JournalRequest,
    Test1Request,
    Test2Request,
)
from sentiment_service import analyze_text_sentiment
from face_service import analyze_face_expression
from recommendation_service import (
    calculate_multi_modal_score,
    calculate_test2_score,
    calculate_daily_composite_score,
    FACE_SCORE_MAP,
)
from dataset_model_service import (
    predict_risk_from_test1,
    generate_30day_diagnosis,
    compute_trend,
)

app = FastAPI(title="Mental Health Diagnostic Platform API", version="2.0.0")

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Root ─────────────────────────────────────────────────────────────────────

@app.get("/")
def read_root():
    return {"message": "Mental Health Diagnostic Platform API v2.0 — Online"}


# ─── AUTH ENDPOINTS ───────────────────────────────────────────────────────────

@app.post("/api/auth/register", response_model=Token)
async def register(user: UserRegister):
    users_col = get_collection("users")
    existing_user = await users_col.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_password = get_password_hash(user.password)
    user_id = str(uuid.uuid4())
    new_user = {
        "user_id": user_id,
        "username": user.username,
        "email": user.email,
        "password_hash": hashed_password,
        "is_anonymous": False,
        "created_at": datetime.utcnow(),
    }
    await users_col.insert_one(new_user)

    access_token = create_access_token(
        data={"sub": user.email, "is_anonymous": False, "user_id": user_id}
    )
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "username": user.username,
        "is_anonymous": False,
    }


@app.post("/api/auth/login", response_model=Token)
async def login(user: UserLogin):
    users_col = get_collection("users")
    db_user = await users_col.find_one({"email": user.email})
    if not db_user or not verify_password(user.password, db_user["password_hash"]):
        raise HTTPException(status_code=400, detail="Incorrect email or password")

    access_token = create_access_token(
        data={"sub": db_user["email"], "is_anonymous": False, "user_id": db_user["user_id"]}
    )
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "username": db_user["username"],
        "is_anonymous": False,
    }


@app.post("/api/auth/anonymous", response_model=Token)
async def anonymous_login():
    user_id = f"anon-{uuid.uuid4()}"
    username = f"Guest-{user_id[:8]}"
    email = f"{user_id}@anonymous.com"

    users_col = get_collection("users")
    new_user = {
        "user_id": user_id,
        "username": username,
        "email": email,
        "is_anonymous": True,
        "created_at": datetime.utcnow(),
    }
    await users_col.insert_one(new_user)

    access_token = create_access_token(
        data={"sub": email, "is_anonymous": True, "user_id": user_id}
    )
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "username": username,
        "is_anonymous": True,
    }


# ─── TEST 1: PHQ-9 Style Questionnaire (40%) ──────────────────────────────────

@app.post("/api/checkin/test1")
async def submit_test1(
    payload: Test1Request,
    current_user: dict = Depends(get_current_user),
):
    """
    Accepts 9-question PHQ-9-style answers (mapped to dataset features).
    Returns a wellness score 0–100 via the Random Forest ML model.
    Weight: 40% of daily composite score.
    """
    answers = payload.dict()
    test1_score = predict_risk_from_test1(answers)

    # Determine risk label
    if test1_score >= 75:
        risk_level = "Low Risk"
    elif test1_score >= 55:
        risk_level = "Mild Risk"
    elif test1_score >= 35:
        risk_level = "Moderate Risk"
    else:
        risk_level = "High Risk"

    # Persist
    col = get_collection("test1_responses")
    doc = {
        "user_id": current_user["user_id"],
        "answers": answers,
        "test1_score": test1_score,
        "risk_level": risk_level,
        "date": datetime.utcnow().strftime("%Y-%m-%d"),
        "created_at": datetime.utcnow(),
    }
    await col.insert_one(doc)

    return {
        "test1_score": test1_score,
        "risk_level": risk_level,
        "weight": "40%",
        "breakdown": {
            "family_history": answers.get("family_history"),
            "growing_stress": answers.get("growing_stress"),
            "mood_swings": answers.get("mood_swings"),
            "coping_struggles": answers.get("coping_struggles"),
            "social_weakness": answers.get("social_weakness"),
        },
    }


# ─── TEST 2: Lifestyle Check-In (40%) ─────────────────────────────────────────

@app.post("/api/checkin/test2")
async def submit_test2(
    payload: Test2Request,
    current_user: dict = Depends(get_current_user),
):
    """
    Lifestyle factors questionnaire — sleep, energy, stress, motivation, etc.
    Returns a wellness score 0–100.
    Weight: 40% of daily composite score.
    """
    test2_score = calculate_test2_score(
        sleep_quality=payload.sleep_quality,
        energy_level=payload.energy_level,
        stress_level=payload.stress_level,
        motivation=payload.motivation,
        social_interaction=payload.social_interaction,
        physical_activity=payload.physical_activity,
        appetite=payload.appetite,
    )

    # Persist
    col = get_collection("test2_responses")
    doc = {
        "user_id": current_user["user_id"],
        "answers": payload.dict(),
        "test2_score": test2_score,
        "date": datetime.utcnow().strftime("%Y-%m-%d"),
        "created_at": datetime.utcnow(),
    }
    await col.insert_one(doc)

    return {
        "test2_score": test2_score,
        "weight": "40%",
        "breakdown": payload.dict(),
    }


# ─── CAMERA FACE ANALYSIS (20%) ───────────────────────────────────────────────

@app.post("/api/analyze/face")
async def analyze_face(
    payload: FaceAnalysisRequest,
    current_user: dict = Depends(get_current_user),
):
    """
    Accepts a base64 webcam image, runs DeepFace emotion analysis.
    Returns dominant emotion and a face_score 0–100.
    Weight: 20% of daily composite score.
    """
    analysis = analyze_face_expression(payload.image_base64)
    dominant_emotion = analysis.get("dominant_emotion", "Neutral")
    face_score = FACE_SCORE_MAP.get(dominant_emotion, 60.0)

    face_analysis_col = get_collection("face_analysis")
    entry = {
        "user_id": current_user["user_id"],
        "emotions": analysis["emotions"],
        "dominant_emotion": dominant_emotion,
        "face_score": face_score,
        "date": datetime.utcnow().strftime("%Y-%m-%d"),
        "created_at": datetime.utcnow(),
    }
    await face_analysis_col.insert_one(entry)

    return {
        "emotions": analysis["emotions"],
        "dominant_emotion": dominant_emotion,
        "face_score": face_score,
        "weight": "20%",
    }


# ─── DAILY COMPOSITE SCORE (Combine all 3) ────────────────────────────────────

@app.post("/api/daily-score")
async def compute_daily_score(current_user: dict = Depends(get_current_user)):
    """
    Fetches today's Test1, Test2, and Face results for the user.
    Computes the weighted composite score: Test1×40% + Test2×40% + Face×20%.
    Saves and returns the daily score record.
    """
    user_id = current_user["user_id"]
    today = datetime.utcnow().strftime("%Y-%m-%d")

    # Fetch today's most recent results for each test
    t1_col = get_collection("test1_responses")
    t2_col = get_collection("test2_responses")
    face_col = get_collection("face_analysis")
    scores_col = get_collection("daily_scores")

    t1 = await t1_col.find_one({"user_id": user_id, "date": today}, sort=[("created_at", -1)])
    t2 = await t2_col.find_one({"user_id": user_id, "date": today}, sort=[("created_at", -1)])
    face = await face_col.find_one({"user_id": user_id, "date": today}, sort=[("created_at", -1)])

    if not t1 and not t2:
        raise HTTPException(
            status_code=400,
            detail="Please complete at least Test 1 and Test 2 before computing daily score.",
        )

    test1_score = t1["test1_score"] if t1 else None
    test2_score = t2["test2_score"] if t2 else None
    face_score = face["face_score"] if face else None

    result = calculate_daily_composite_score(test1_score, test2_score, face_score)

    # Check if a score already exists for today — update or insert
    existing = await scores_col.find_one({"user_id": user_id, "date": today})
    score_doc = {
        "user_id": user_id,
        "date": today,
        "test1_score": test1_score,
        "test2_score": test2_score,
        "face_score": face_score,
        "composite_score": result["composite_score"],
        "wellness_status": result["wellness_status"],
        "weights_used": result["weights_used"],
        "recommendations": result["recommendations"],
        "updated_at": datetime.utcnow(),
    }

    if existing:
        await scores_col.update_one({"user_id": user_id, "date": today}, {"$set": score_doc})
    else:
        score_doc["created_at"] = datetime.utcnow()
        await scores_col.insert_one(score_doc)

    return result


# ─── GET TODAY'S STATUS ───────────────────────────────────────────────────────

@app.get("/api/today-status")
async def get_today_status(current_user: dict = Depends(get_current_user)):
    """
    Returns which tests have been completed today and the current daily score.
    """
    user_id = current_user["user_id"]
    today = datetime.utcnow().strftime("%Y-%m-%d")

    t1_col = get_collection("test1_responses")
    t2_col = get_collection("test2_responses")
    face_col = get_collection("face_analysis")
    scores_col = get_collection("daily_scores")

    t1 = await t1_col.find_one({"user_id": user_id, "date": today})
    t2 = await t2_col.find_one({"user_id": user_id, "date": today})
    face = await face_col.find_one({"user_id": user_id, "date": today})
    score = await scores_col.find_one({"user_id": user_id, "date": today})

    return {
        "date": today,
        "test1_done": t1 is not None,
        "test2_done": t2 is not None,
        "face_done": face is not None,
        "all_done": t1 is not None and t2 is not None,
        "daily_score": score["composite_score"] if score else None,
        "wellness_status": score["wellness_status"] if score else None,
        "test1_score": t1["test1_score"] if t1 else None,
        "test2_score": t2["test2_score"] if t2 else None,
        "face_score": face["face_score"] if face else None,
    }


# ─── 30-DAY REPORT ────────────────────────────────────────────────────────────

@app.get("/api/report/30day")
async def get_30day_report(current_user: dict = Depends(get_current_user)):
    """
    Fetches last 30 days of daily scores and generates a comprehensive
    mental health diagnosis report with trend analysis.
    """
    user_id = current_user["user_id"]
    scores_col = get_collection("daily_scores")

    # Fetch up to 30 most recent days
    cursor = scores_col.find({"user_id": user_id}, sort=[("date", -1)], limit=30)
    records = await cursor.to_list(length=30)
    records.reverse()  # Chronological order

    if not records:
        return {
            "days_completed": 0,
            "message": "No check-in data found. Start your 30-day journey today!",
            "daily_scores": [],
        }

    scores = [r["composite_score"] for r in records]
    avg_score = sum(scores) / len(scores)
    trend = compute_trend(scores)
    diagnosis = generate_30day_diagnosis(avg_score, scores, trend)

    daily_data = []
    for r in records:
        daily_data.append({
            "date": r["date"],
            "composite_score": r["composite_score"],
            "wellness_status": r.get("wellness_status", ""),
            "test1_score": r.get("test1_score"),
            "test2_score": r.get("test2_score"),
            "face_score": r.get("face_score"),
        })

    return {
        "days_completed": len(records),
        "is_complete": len(records) >= 30,
        "avg_score": round(avg_score, 1),
        "min_score": round(min(scores), 1),
        "max_score": round(max(scores), 1),
        "trend": trend,
        "diagnosis": diagnosis,
        "daily_scores": daily_data,
        "generated_at": datetime.utcnow().isoformat(),
    }


@app.get("/api/report/progress")
async def get_progress(current_user: dict = Depends(get_current_user)):
    """
    Returns the last 30 days of daily scores as a chart-ready array.
    Useful for the progress chart on the dashboard.
    """
    user_id = current_user["user_id"]
    scores_col = get_collection("daily_scores")

    cursor = scores_col.find({"user_id": user_id}, sort=[("date", -1)], limit=30)
    records = await cursor.to_list(length=30)
    records.reverse()

    return {
        "days_completed": len(records),
        "streak": _compute_streak(records),
        "data": [
            {
                "date": r["date"],
                "score": r["composite_score"],
                "status": r.get("wellness_status", ""),
            }
            for r in records
        ],
    }


def _compute_streak(records: list) -> int:
    """Count consecutive daily check-in streak ending today."""
    if not records:
        return 0
    today = datetime.utcnow().date()
    streak = 0
    for r in reversed(records):
        record_date = date.fromisoformat(r["date"])
        expected = today - timedelta(days=streak)
        if record_date == expected:
            streak += 1
        else:
            break
    return streak


# ─── EXISTING ENDPOINTS (Legacy/Backward Compat) ──────────────────────────────

@app.post("/api/analyze/text")
async def analyze_text(
    payload: TextAnalysisRequest,
    current_user: dict = Depends(get_current_user),
):
    analysis = analyze_text_sentiment(payload.text)

    text_analysis_col = get_collection("text_analysis")
    entry = {
        "user_id": current_user["user_id"],
        "text": payload.text,
        "emotion": analysis["emotion"],
        "confidence": analysis["confidence"],
        "burnout_risk": analysis["burnout_risk"],
        "created_at": datetime.utcnow(),
    }
    await text_analysis_col.insert_one(entry)
    return analysis


@app.post("/api/checkin")
async def daily_checkin(
    checkin: DailyCheckInRequest,
    current_user: dict = Depends(get_current_user),
):
    mood_entries_col = get_collection("mood_entries")

    checkin_doc = {
        "user_id": current_user["user_id"],
        "energy": checkin.energy,
        "sleep": checkin.sleep,
        "stress": checkin.stress,
        "motivation": checkin.motivation,
        "social_interaction": checkin.social_interaction,
        "mood": checkin.mood,
        "created_at": datetime.utcnow(),
    }
    await mood_entries_col.insert_one(checkin_doc)

    text_col = get_collection("text_analysis")
    face_col = get_collection("face_analysis")

    latest_text = await text_col.find_one(
        {"user_id": current_user["user_id"]}, sort=[("created_at", -1)]
    )
    latest_face = await face_col.find_one(
        {"user_id": current_user["user_id"]}, sort=[("created_at", -1)]
    )

    text_emotion = latest_text["emotion"] if latest_text else checkin.mood.capitalize()
    face_emotion = latest_face["dominant_emotion"] if latest_face else None

    rec_result = calculate_multi_modal_score(
        text_emotion=text_emotion,
        survey_data={
            "sleep": checkin.sleep,
            "stress": checkin.stress,
            "energy": checkin.energy,
            "motivation": checkin.motivation,
            "social_interaction": checkin.social_interaction,
        },
        face_emotion=face_emotion,
    )

    recs_col = get_collection("recommendations")
    rec_doc = {
        "user_id": current_user["user_id"],
        "wellness_status": rec_result["wellness_status"],
        "score": rec_result["score"],
        "recommendations": rec_result["recommendations"],
        "created_at": datetime.utcnow(),
    }
    await recs_col.insert_one(rec_doc)

    return {
        "checkin_id": str(checkin_doc.get("_id", "")),
        "wellness_status": rec_result["wellness_status"],
        "score": rec_result["score"],
        "recommendations": rec_result["recommendations"],
    }


@app.post("/api/journal")
async def submit_journal(
    payload: JournalRequest,
    current_user: dict = Depends(get_current_user),
):
    emergency_keywords = ["hurt myself", "suicide", "end my life", "kill myself", "want to die"]
    is_emergency = any(keyword in payload.text.lower() for keyword in emergency_keywords)

    if is_emergency:
        return {
            "emergency_trigger": True,
            "summary": "Emergency warning triggered",
            "key_feelings": ["Burnout Risk", "High Stress"],
            "suggestions": [
                "This app cannot provide professional emergency help.",
                "Please contact support or dial emergency services immediately.",
                "Talk to someone you trust.",
            ],
        }

    analysis = analyze_text_sentiment(payload.text)

    summary = f"Journal entry recorded reflecting {analysis['emotion']} feelings."
    key_feelings = [analysis["emotion"]]

    if analysis["emotion"] in ["Stress", "Burnout Risk", "Sad", "Anxious"]:
        suggestions = [
            "Consider expressing these thoughts to a close friend.",
            "Take 5 minutes to ground yourself with deep breathing.",
            "A warm bath or stepping outside might help clear your mind.",
        ]
    else:
        suggestions = [
            "Keep capturing these positive vibes!",
            "What was the highlight of this experience?",
            "Share your joy with someone around you.",
        ]

    journals_col = get_collection("journal_entries")
    journal_doc = {
        "user_id": current_user["user_id"],
        "text": payload.text,
        "summary": summary,
        "key_feelings": key_feelings,
        "suggestions": suggestions,
        "created_at": datetime.utcnow(),
    }
    await journals_col.insert_one(journal_doc)

    journal_doc["id"] = str(journal_doc["_id"])
    del journal_doc["_id"]
    return journal_doc


@app.get("/api/dashboard")
async def get_dashboard_metrics(current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]

    mood_entries_col = get_collection("mood_entries")
    recs_col = get_collection("recommendations")
    scores_col = get_collection("daily_scores")

    checkins = await mood_entries_col.find(
        {"user_id": user_id}, sort=[("created_at", -1)], limit=7
    ).to_list(length=7)
    checkins.reverse()

    weekly_trend = []
    stress_graph = []
    sleep_correlation = []

    for checkin in checkins:
        day_str = checkin["created_at"].strftime("%a")
        weekly_trend.append({
            "day": day_str,
            "energy": checkin["energy"],
            "motivation": checkin["motivation"],
            "social": checkin["social_interaction"],
        })
        stress_graph.append({"day": day_str, "stress": checkin["stress"]})
        sleep_correlation.append({"day": day_str, "sleep": checkin["sleep"], "stress": checkin["stress"]})

    all_checkins = await mood_entries_col.find({"user_id": user_id}).to_list(length=100)
    mood_counts = {}
    for entry in all_checkins:
        m = entry.get("mood", "neutral").capitalize()
        mood_counts[m] = mood_counts.get(m, 0) + 1

    mood_heatmap = [{"name": k, "value": v} for k, v in mood_counts.items()]

    latest_rec_doc = await recs_col.find_one({"user_id": user_id}, sort=[("created_at", -1)])
    latest_rec = None
    if latest_rec_doc:
        latest_rec = {
            "wellness_status": latest_rec_doc["wellness_status"],
            "score": latest_rec_doc["score"],
            "recommendations": latest_rec_doc["recommendations"],
            "created_at": latest_rec_doc["created_at"],
        }

    # New: last 30 daily composite scores
    daily_cursor = scores_col.find({"user_id": user_id}, sort=[("date", -1)], limit=30)
    daily_records = await daily_cursor.to_list(length=30)
    daily_records.reverse()
    daily_progress = [{"date": r["date"], "score": r["composite_score"]} for r in daily_records]

    return {
        "weeklyTrend": weekly_trend,
        "stressGraph": stress_graph,
        "sleepCorrelation": sleep_correlation,
        "moodHeatmap": mood_heatmap,
        "latestRecommendation": latest_rec,
        "dailyProgress": daily_progress,
        "daysCompleted": len(daily_records),
    }
