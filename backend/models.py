from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime

# --- AUTH SCHEMAS ---

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=6)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    username: str
    is_anonymous: bool

class TokenData(BaseModel):
    email: Optional[str] = None
    is_anonymous: bool = False

# --- MOOD/CHECK-IN SCHEMAS ---

class DailyCheckInRequest(BaseModel):
    energy: int = Field(..., ge=1, le=10)
    sleep: float = Field(..., ge=0.0, le=24.0)
    stress: int = Field(..., ge=1, le=10)
    motivation: int = Field(..., ge=1, le=10)
    social_interaction: int = Field(..., ge=1, le=10)
    mood: str  # e.g. "happy", "sad", "anxious", "angry", "stressed", "neutral"

class DailyCheckInResponse(BaseModel):
    id: str
    user_id: str
    energy: int
    sleep: float
    stress: int
    motivation: int
    social_interaction: int
    mood: str
    created_at: datetime

# ─── TEST 1 — PHQ-9 Style Mental Health Questionnaire (40%) ───────────────────

class Test1Request(BaseModel):
    """
    Questions mapped to Mental Health Dataset columns.
    Used for the dataset ML model prediction.
    """
    gender: str = Field(default="Male", description="Male / Female")
    occupation: str = Field(default="Corporate", description="Corporate / Student / Business / Housewife / Others")
    self_employed: bool = Field(default=False)
    family_history: bool = Field(default=False, description="Family history of mental illness")
    days_indoors: str = Field(
        default="1-14 days",
        description="Go out Every day / 1-14 days / 15-30 days / 31-60 days / More than 2 months"
    )
    growing_stress: str = Field(default="No", description="Yes / No / Maybe")
    changes_habits: str = Field(default="No", description="Yes / No / Maybe")
    mental_health_history: bool = Field(default=False)
    mood_swings: str = Field(default="Low", description="Low / Medium / High")
    coping_struggles: bool = Field(default=False)
    work_interest: str = Field(default="Yes", description="Yes / No / Maybe")
    social_weakness: str = Field(default="No", description="Yes / No / Maybe")

class Test1Response(BaseModel):
    test1_score: float  # 0–100 wellness score
    risk_level: str
    breakdown: Dict[str, Any]

# ─── TEST 2 — Lifestyle Check-In (40%) ───────────────────────────────────────

class Test2Request(BaseModel):
    """
    Lifestyle and wellbeing factors scored 1–10.
    Higher values = better wellbeing.
    """
    sleep_quality: int = Field(..., ge=1, le=10, description="1=very poor, 10=excellent")
    energy_level: int = Field(..., ge=1, le=10, description="1=exhausted, 10=energized")
    stress_level: int = Field(..., ge=1, le=10, description="1=no stress, 10=extreme stress")
    motivation: int = Field(..., ge=1, le=10, description="1=no motivation, 10=highly motivated")
    social_interaction: int = Field(..., ge=1, le=10, description="1=none, 10=very social")
    physical_activity: int = Field(..., ge=1, le=10, description="1=none, 10=very active")
    appetite: int = Field(..., ge=1, le=10, description="1=poor, 10=healthy")

class Test2Response(BaseModel):
    test2_score: float  # 0–100 wellness score
    breakdown: Dict[str, Any]

# ─── FACE ANALYSIS (20%) ─────────────────────────────────────────────────────

class FaceAnalysisRequest(BaseModel):
    image_base64: str  # Base64 string from camera

class FaceAnalysisResponse(BaseModel):
    emotions: Dict[str, float]
    dominant_emotion: str
    face_score: float  # 0–100

# ─── DAILY COMPOSITE SCORE ────────────────────────────────────────────────────

class DailyScoreRecord(BaseModel):
    user_id: str
    date: str  # YYYY-MM-DD
    test1_score: Optional[float] = None  # 0–100
    test2_score: Optional[float] = None  # 0–100
    face_score: Optional[float] = None   # 0–100
    composite_score: float              # Weighted final score (0–100)
    wellness_status: str
    recommendations: List[str]
    created_at: datetime

# ─── 30-DAY REPORT ────────────────────────────────────────────────────────────

class ThirtyDayReport(BaseModel):
    user_id: str
    days_completed: int
    avg_score: float
    min_score: float
    max_score: float
    trend: str  # improving / declining / stable
    diagnosis: Dict[str, Any]
    daily_scores: List[Dict[str, Any]]
    generated_at: datetime

# --- AI ANALYSIS SCHEMAS ---

class TextAnalysisRequest(BaseModel):
    text: str

class TextAnalysisResponse(BaseModel):
    text: str
    emotion: str
    confidence: float
    burnout_risk: bool
    created_at: datetime

# --- RECOMMENDATION SCHEMAS ---

class RecommendationResponse(BaseModel):
    wellness_status: str
    recommendations: List[str]
    created_at: datetime

# --- JOURNAL SCHEMAS ---

class JournalRequest(BaseModel):
    text: str

class JournalResponse(BaseModel):
    id: str
    user_id: str
    text: str
    summary: str
    key_feelings: List[str]
    suggestions: List[str]
    created_at: datetime
