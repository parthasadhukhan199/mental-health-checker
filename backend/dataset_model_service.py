"""
dataset_model_service.py
ML service trained on the Mental Health Dataset.
Provides risk scoring for Test 1 (PHQ-9 style) and 30-day diagnostics.
"""

import os
import pickle
import pandas as pd
import numpy as np
from typing import Dict, Any, List

# Dataset path (relative to this file)
DATASET_PATH = os.path.join(os.path.dirname(__file__), "..", "datasets", "Mental Health Dataset.csv")
def get_model_cache_path(model_type: str) -> str:
    return os.path.join(os.path.dirname(__file__), f"local_model.pkl")

# Also check for the older local_model.pkl as secondary fallback (for backward compat)
LOCAL_MODEL_FALLBACK = os.path.join(os.path.dirname(__file__), "local_model.pkl")

# Global cached models
_models = {}
_feature_names = None

# ─── Feature Engineering ──────────────────────────────────────────────────────

DAYS_INDOORS_MAP = {
    "Go out Every day": 0,
    "1-14 days": 1,
    "15-30 days": 2,
    "31-60 days": 3,
    "More than 2 months": 4,
}

MOOD_SWING_MAP = {"Low": 0, "Medium": 1, "High": 2}

BINARY_MAP = {"No": 0, "Yes": 1}
TERNARY_MAP = {"No": 0, "Maybe": 1, "Yes": 2}

OCCUPATION_MAP = {
    "Corporate": 0,
    "Student": 1,
    "Business": 2,
    "Housewife": 3,
    "Others": 4,
}

GENDER_MAP = {"Female": 0, "Male": 1}


def _encode_row(row: pd.Series) -> List[float]:
    """Convert a dataset row into a numeric feature vector."""
    return [
        GENDER_MAP.get(str(row.get("Gender", "Male")), 0),
        OCCUPATION_MAP.get(str(row.get("Occupation", "Corporate")), 0),
        BINARY_MAP.get(str(row.get("self_employed", "No")), 0),
        BINARY_MAP.get(str(row.get("family_history", "No")), 0),
        DAYS_INDOORS_MAP.get(str(row.get("Days_Indoors", "1-14 days")), 1),
        BINARY_MAP.get(str(row.get("Growing_Stress", "No")), 0),
        TERNARY_MAP.get(str(row.get("Changes_Habits", "No")), 0),
        BINARY_MAP.get(str(row.get("Mental_Health_History", "No")), 0),
        MOOD_SWING_MAP.get(str(row.get("Mood_Swings", "Medium")), 1),
        BINARY_MAP.get(str(row.get("Coping_Struggles", "No")), 0),
        TERNARY_MAP.get(str(row.get("Work_Interest", "No")), 0),
        TERNARY_MAP.get(str(row.get("Social_Weakness", "No")), 0),
    ]


FEATURE_NAMES = [
    "gender", "occupation", "self_employed", "family_history",
    "days_indoors", "growing_stress", "changes_habits",
    "mental_health_history", "mood_swings", "coping_struggles",
    "work_interest", "social_weakness",
]


def _train_and_cache_model(model_type: str = "rf"):
    """Load dataset, train chosen model, cache to disk."""
    from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
    from sklearn.linear_model import LogisticRegression
    from sklearn.model_selection import train_test_split

    print("[dataset_model_service] Loading Mental Health Dataset...")
    try:
        df = pd.read_csv(DATASET_PATH, on_bad_lines="skip")
    except Exception as e:
        print(f"[dataset_model_service] Warning: Could not load dataset: {e}")
        return None

    # Drop rows with missing treatment column
    df = df.dropna(subset=["treatment"])
    df["treatment_binary"] = (df["treatment"].str.strip() == "Yes").astype(int)

    # Build feature matrix
    rows = []
    for _, row in df.iterrows():
        rows.append(_encode_row(row))

    X = np.array(rows, dtype=float)
    y = df["treatment_binary"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    if model_type == "lr":
        clf = LogisticRegression(max_iter=1000, random_state=42)
    elif model_type == "gb":
        clf = GradientBoostingClassifier(n_estimators=100, random_state=42)
    else:
        # Default to Random Forest
        clf = RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1)
        
    clf.fit(X_train, y_train)

    acc = clf.score(X_test, y_test)
    print(f"[dataset_model_service] {model_type.upper()} Model trained. Test accuracy: {acc:.2%}")

    # Cache model
    cache_path = get_model_cache_path(model_type)
    with open(cache_path, "wb") as f:
        pickle.dump({"model": clf, "accuracy": acc, "model_type": model_type}, f)

    return clf


def _get_model(model_type: str = "rf"):
    """Return cached model, loading or training as needed."""
    global _models
    if model_type in _models and _models[model_type] is not None:
        return _models[model_type]

    cache_path = get_model_cache_path(model_type)
    
    # Check primary cache
    if os.path.exists(cache_path):
        try:
            with open(cache_path, "rb") as f:
                data = pickle.load(f)
                _models[model_type] = data["model"]
                print(f"[dataset_model_service] Loaded cached {model_type.upper()} model (acc={data.get('accuracy', '?'):.2%})")
                return _models[model_type]
        except Exception:
            pass  # Re-train if cache is corrupt

    # Check fallback local_model.pkl (may be different schema — just try)
    if model_type == "rf" and os.path.exists(LOCAL_MODEL_FALLBACK):
        try:
            with open(LOCAL_MODEL_FALLBACK, "rb") as f:
                data = pickle.load(f)
                # local_model may be text classification — only use if it has predict_proba
                loaded = data.get("model", data) if isinstance(data, dict) else data
                if hasattr(loaded, "predict_proba") and hasattr(loaded, "n_features_in_"):
                    # Make sure it has the right number of features (12)
                    if getattr(loaded, "n_features_in_", 0) == 12:
                        _models[model_type] = loaded
                        print("[dataset_model_service] Loaded local_model.pkl fallback (12-feature RF)")
                        return _models[model_type]
        except Exception as e:
            print(f"[dataset_model_service] local_model.pkl not compatible: {e}")

    _models[model_type] = _train_and_cache_model(model_type)
    return _models[model_type]


# ─── Public API ───────────────────────────────────────────────────────────────

def predict_risk_from_test1(test1_answers: Dict[str, Any], model_type: str = "rf") -> float:
    """
    Takes Test 1 (PHQ-9 style) answers and returns a wellness score 0–100.
    Higher = healthier (lower risk).
    """
    model = _get_model(model_type)

    # Map test1 fields to dataset feature vector
    row = {
        "Gender": test1_answers.get("gender", "Male"),
        "Occupation": test1_answers.get("occupation", "Corporate"),
        "self_employed": "Yes" if test1_answers.get("self_employed", False) else "No",
        "family_history": "Yes" if test1_answers.get("family_history", False) else "No",
        "Days_Indoors": test1_answers.get("days_indoors", "1-14 days"),
        "Growing_Stress": test1_answers.get("growing_stress", "No"),
        "Changes_Habits": test1_answers.get("changes_habits", "No"),
        "Mental_Health_History": "Yes" if test1_answers.get("mental_health_history", False) else "No",
        "Mood_Swings": test1_answers.get("mood_swings", "Low"),
        "Coping_Struggles": "Yes" if test1_answers.get("coping_struggles", False) else "No",
        "Work_Interest": test1_answers.get("work_interest", "Yes"),
        "Social_Weakness": test1_answers.get("social_weakness", "No"),
    }

    if model is None:
        # Fallback: simple heuristic from answers
        return _heuristic_score(test1_answers)

    features = np.array([_encode_row(pd.Series(row))], dtype=float)

    try:
        # Probability of "needs treatment" (class 1) → invert for wellness
        proba = model.predict_proba(features)[0]
        risk_prob = proba[1]  # probability of needing treatment
        wellness_score = round((1.0 - risk_prob) * 100, 1)
        return wellness_score
    except Exception as e:
        print(f"[dataset_model_service] Prediction error: {e}")
        return _heuristic_score(test1_answers)


def _heuristic_score(answers: Dict[str, Any]) -> float:
    """Simple rule-based fallback score."""
    risk_points = 0
    max_points = 9

    if answers.get("growing_stress") == "Yes": risk_points += 1
    if answers.get("changes_habits") in ["Yes", "Maybe"]: risk_points += 1
    if answers.get("mental_health_history"): risk_points += 1
    if answers.get("mood_swings") == "High": risk_points += 1
    if answers.get("coping_struggles"): risk_points += 1
    if answers.get("work_interest") == "No": risk_points += 1
    if answers.get("social_weakness") in ["Yes", "Maybe"]: risk_points += 1
    if answers.get("family_history"): risk_points += 1
    if answers.get("days_indoors") in ["31-60 days", "More than 2 months"]: risk_points += 1

    return round((1 - risk_points / max_points) * 100, 1)


def generate_30day_diagnosis(avg_score: float, scores: List[float], trend: str) -> Dict[str, Any]:
    """
    Given a 30-day average wellness score, return a clinical diagnosis category and recommendations.
    """
    if avg_score >= 75:
        category = "Mentally Healthy"
        level = "optimal"
        icon = "✅"
        color = "#22c55e"
        description = "Your mental health indicators have been consistently positive over the past 30 days. Keep maintaining your healthy routines."
        recommendations = [
            "Continue your current wellness routine — it's clearly working.",
            "Consider journaling about what's contributing to your positive state.",
            "Share your positive energy and support others around you.",
            "Set a new personal growth goal to keep momentum going.",
            "Celebrate this achievement — 30 days of consistent check-ins is huge!",
        ]
    elif avg_score >= 55:
        category = "Mild Stress / Anxiety"
        level = "mild"
        icon = "⚠️"
        color = "#eab308"
        description = "You've shown mild signs of stress and anxiety over the last 30 days. With some targeted interventions, you can significantly improve your score."
        recommendations = [
            "Establish a consistent sleep schedule — aim for 7–9 hours nightly.",
            "Practice 10 minutes of mindfulness or meditation daily.",
            "Increase social interactions — connect with friends or family regularly.",
            "Limit screen time before bed to improve sleep quality.",
            "Consider speaking with a counselor for preventive guidance.",
        ]
    elif avg_score >= 35:
        category = "Moderate Risk"
        level = "moderate"
        icon = "🟡"
        color = "#f97316"
        description = "Your 30-day analysis indicates moderate mental health risk. Professional consultation is recommended to address underlying stressors."
        recommendations = [
            "Schedule an appointment with a mental health professional soon.",
            "Practice daily breathing exercises (4-7-8 technique).",
            "Create a structured daily routine to reduce uncertainty.",
            "Reduce caffeine intake and prioritize sleep.",
            "Engage in physical activity at least 3 times per week.",
            "Talk to someone you trust about what you are experiencing.",
        ]
    else:
        category = "High Risk"
        level = "high"
        icon = "🔴"
        color = "#ef4444"
        description = "Your 30-day data indicates significant mental health distress. Please seek professional help as soon as possible."
        recommendations = [
            "Please consult a licensed mental health professional immediately.",
            "Reach out to a trusted person in your life right now.",
            "Contact a mental health helpline if you feel overwhelmed.",
            "Avoid isolating yourself — stay around supportive people.",
            "Focus on basic self-care: regular meals, sleep, hydration.",
            "Remember: seeking help is a sign of strength, not weakness.",
        ]

    # Trend analysis
    trend_message = ""
    if trend == "improving":
        trend_message = "📈 Your scores have been improving over the 30-day period — great progress!"
    elif trend == "declining":
        trend_message = "📉 Your scores have been declining recently. Extra attention is needed."
    else:
        trend_message = "📊 Your scores have been relatively stable over the 30-day period."

    return {
        "category": category,
        "level": level,
        "icon": icon,
        "color": color,
        "avg_score": round(avg_score, 1),
        "description": description,
        "trend": trend,
        "trend_message": trend_message,
        "recommendations": recommendations,
    }


def compute_trend(scores: List[float]) -> str:
    """Determine if the last 30 days of scores are improving, declining, or stable."""
    if len(scores) < 5:
        return "stable"
    # Compare average of last 10 vs first 10
    first_half = np.mean(scores[:len(scores)//2])
    second_half = np.mean(scores[len(scores)//2:])
    diff = second_half - first_half
    if diff > 5:
        return "improving"
    elif diff < -5:
        return "declining"
    return "stable"


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Mental Health Model Service")
    parser.add_argument("--model", type=str, default="rf", choices=["rf", "lr", "gb"], 
                        help="Model to use: rf (Random Forest), lr (Logistic Regression), gb (Gradient Boosting)")
    parser.add_argument("--all", action="store_true", help="Train/diagnose all supported models")
    args = parser.parse_args()

    models_to_test = ["rf", "lr", "gb"] if args.all else [args.model]

    print(f"\n[dataset_model_service] Initializing for models: {models_to_test}...")
    
    for m_type in models_to_test:
        model = _get_model(m_type)
        
        print("\n" + "="*40)
        print(f"       MODEL DIAGNOSTICS ({m_type.upper()})")
        print("="*40)
        
        if model is not None:
            print(f"Model Type : {type(model).__name__}")
            
            if hasattr(model, "n_features_in_"):
                print(f"Features   : {model.n_features_in_} features expected")
                
            accuracy_str = "N/A"
            model_source = "Unknown"
            
            cache_path = get_model_cache_path(m_type)
            if os.path.exists(cache_path):
                try:
                    with open(cache_path, "rb") as f:
                        data = pickle.load(f)
                        if isinstance(data, dict) and "accuracy" in data:
                            accuracy_str = f"{data['accuracy']:.2%}"
                            model_source = f"{os.path.basename(cache_path)} (Primary Cached Model)"
                except Exception:
                    pass
            
            if model_source == "Unknown" and m_type == "rf" and os.path.exists(LOCAL_MODEL_FALLBACK):
                model_source = "local_model.pkl (Fallback Model)"
                
            print(f"Source     : {model_source}")
            print(f"Accuracy   : {accuracy_str}")
            print("-" * 40)
            print("Status     : READY for predictions")
        else:
            print("Model Type : Rule-based Heuristic")
            print("Status     : READY (Fallback mode, ML model failed to load)")
        print("="*40 + "\n")
