# Mental Health Diagnostic Platform — Implementation Plan

## Overview

Build a complete **Mental Health Diagnostic Platform** on top of the existing FastAPI backend + React frontend scaffold. The platform uses **3 inputs per day** with a weighted scoring system, tracked over **30 days** to generate a comprehensive mental health report.

---

## Platform Architecture

### 3 Daily Inputs (Weighted)
| Input | Weight | Description |
|-------|--------|-------------|
| **Test 1: PHQ-9 Style Questionnaire** | 40% | 9-question depression/stress assessment based on dataset columns (Growing_Stress, Mood_Swings, Coping_Struggles, Work_Interest, Social_Weakness, etc.) |
| **Test 2: Lifestyle Check-In** | 40% | Sleep, energy, habits, family history risk factors, days indoors — drawn from dataset features |
| **Camera: Face Emotion Analysis** | 20% | Detects happy/sad/neutral/anxious using DeepFace; contributes 20% to daily score |

### Scoring System
- **Daily Score** = (Test1_score × 0.40) + (Test2_score × 0.40) + (Face_score × 0.20)
- **30-Day Report** = Aggregate of 30 daily scores with trend analysis + ML-based diagnosis

### ML Model (Dataset-Driven)
- Train a **Random Forest / Logistic Regression** classifier on the Mental Health Dataset
- Features: `Growing_Stress`, `Changes_Habits`, `Mental_Health_History`, `Mood_Swings`, `Coping_Struggles`, `Work_Interest`, `Social_Weakness`, `family_history`, `Days_Indoors`, `Occupation`
- Target: `treatment` (binary: needs treatment or not) — proxy for diagnosis severity
- Model predicts a **risk_probability** (0.0–1.0) used to calibrate daily scores

---

## Proposed Changes

### Backend Changes

#### [MODIFY] [main.py](file:///c:/Users/parth/OneDrive/Desktop/project/backend/main.py)
- Add `/api/checkin/test1` — PHQ-9 style questionnaire endpoint (weight 40%)
- Add `/api/checkin/test2` — Lifestyle factors endpoint (weight 40%)
- Add `/api/daily-score` — Combines all 3 inputs into one daily score (0–100)
- Add `/api/report/30day` — Fetches last 30 days of scores and generates report
- Add `/api/report/progress` — Returns day-by-day chart data for frontend

#### [MODIFY] [models.py](file:///c:/Users/parth/OneDrive/Desktop/project/backend/models.py)
- Add `Test1Request` (PHQ-9 fields from dataset)
- Add `Test2Request` (lifestyle fields)
- Add `DailyScoreRecord` (composite score + breakdown)
- Add `ThirtyDayReport` model

#### [MODIFY] [recommendation_service.py](file:///c:/Users/parth/OneDrive/Desktop/project/backend/recommendation_service.py)
- Update weights to exactly **40 / 40 / 20**
- Generate dataset-informed recommendations
- Add `generate_30_day_report()` function with trend analysis

#### [NEW] dataset_model_service.py
- Load and preprocess Mental Health Dataset CSV
- Train/load ML model (Random Forest on treatment prediction)
- `predict_risk_score(features)` → returns 0.0–1.0 risk probability
- Converts probability to 0–100 scale for daily scoring

#### [MODIFY] [requirements.txt](file:///c:/Users/parth/OneDrive/Desktop/project/backend/requirements.txt)
- Add `scikit-learn`, `pandas` (if not present)

---

### Frontend Changes (New React App in `/frontend`)

#### [NEW] React Frontend (Vite + Vanilla CSS)
A full multi-page React app with the following screens:

1. **Landing / Login Page** — Auth (register/login/guest)
2. **Dashboard** — Daily score gauge, 30-day progress bar, streak counter
3. **Test 1 Page** — PHQ-9 style questionnaire (9 questions, radio buttons)
4. **Test 2 Page** — Lifestyle check-in (sliders + toggles)
5. **Camera Test Page** — Webcam capture, face analysis result display
6. **Daily Summary** — Breakdown of today's 3 scores + weighted total
7. **30-Day Report Page** — Line chart progress + ML diagnosis + recommendations

#### Key UI Features
- 🌙 **Dark theme** with teal/purple gradient accents
- Animated score gauge (0–100)
- Calendar heatmap for 30-day streak
- Glassmorphism cards for each test
- Emotion bubbles from face detection result
- PDF-style printable 30-day report

---

## Scoring Logic Detail

### Test 1 — PHQ-9 Mental Health Questionnaire (40%)
Maps dataset columns to clinical questions:
- Q1: Growing Stress (Yes/No/Sometimes)
- Q2: Mood Swings (Low/Medium/High)
- Q3: Coping Struggles (Yes/No)
- Q4: Work/Study Interest (Yes/Maybe/No)
- Q5: Social Weakness (Yes/Maybe/No)
- Q6: Mental Health History (Yes/No)
- Q7: Habit Changes (Yes/Maybe/No)
- Q8: Family History of Mental Health Issues (Yes/No)
- Q9: Days Spent Indoors (Go out every day → More than 2 months)

Each answer maps to a risk score 0–10. Average → normalized to 0–100.

### Test 2 — Lifestyle Factors (40%)
- Sleep quality (0–10 slider)
- Energy level (0–10 slider)
- Stress level (0–10 slider)
- Motivation (0–10 slider)
- Social interaction (0–10 slider)
Average of inverse scores → 0–100 wellness score

### Camera — Face Emotion (20%)
| Emotion | Score |
|---------|-------|
| Happy | 85 |
| Neutral | 60 |
| Anxious | 35 |
| Sad | 25 |
| Angry | 20 |

### 30-Day Report Diagnosis Categories
| Avg Score | Diagnosis |
|-----------|-----------|
| 75–100 | ✅ Mentally Healthy |
| 55–74 | ⚠️ Mild Stress/Anxiety |
| 35–54 | 🟡 Moderate Risk — Recommend Consultation |
| 0–34 | 🔴 High Risk — Professional Help Strongly Advised |

---

## Open Questions

> [!IMPORTANT]
> **Q1: Authentication** — Should users register/login to track 30-day history, or is guest/local storage OK for now?

> [!IMPORTANT]
> **Q2: Database** — Is MongoDB running locally? The backend uses `mongodb://localhost:27017`. If not available, should we use SQLite or a local JSON file as fallback?

> [!NOTE]
> **Q3: Camera** — The face detection uses DeepFace (Python library). This requires a Python backend to be running. Is the backend server currently running, or do we need to set it up?

---

## Verification Plan

### Automated
- Complete a full daily check-in (Test1 + Test2 + Camera) and verify score calculation
- Submit 3+ check-ins and verify `/api/report/30day` returns correct trend

### Manual
- User can visually see the daily score gauge update after each test
- Day 30 report renders charts and diagnosis with recommendations
