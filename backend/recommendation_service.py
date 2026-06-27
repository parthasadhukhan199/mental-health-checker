from typing import List, Dict, Optional

# ─── Emotion → Face Score Mapping (0–100, higher = healthier) ─────────────────
FACE_SCORE_MAP = {
    "Happy": 85.0,
    "Neutral": 60.0,
    "Anxious": 35.0,
    "Sad": 25.0,
    "Angry": 20.0,
    "Stress": 20.0,
    "Burnout Risk": 10.0,
}

# Legacy stress-risk map kept for backward compat
STRESS_SCORE_MAP = {
    "Happy": 2.0,
    "Neutral": 4.0,
    "Anxious": 7.0,
    "Sad": 7.0,
    "Angry": 8.0,
    "Stress": 9.0,
    "Burnout Risk": 10.0,
}

# ─── Test 2 Scorer ────────────────────────────────────────────────────────────

def calculate_test2_score(
    sleep_quality: int,
    energy_level: int,
    stress_level: int,
    motivation: int,
    social_interaction: int,
    physical_activity: int,
    appetite: int,
) -> float:
    """
    Converts lifestyle inputs to a 0–100 wellness score.
    Stress is inverted (high stress = low score).
    Returns 0–100 (higher = healthier).
    """
    # Invert stress: scale 1–10 → wellness contribution 0–10
    stress_contrib = (11 - stress_level)

    # All others: direct wellness contributors (1–10 range)
    raw = (
        sleep_quality
        + energy_level
        + stress_contrib
        + motivation
        + social_interaction
        + physical_activity
        + appetite
    )

    # Max possible = 7 × 10 = 70, min = 7 × 1 = 7
    score = ((raw - 7) / (70 - 7)) * 100
    return round(max(0.0, min(100.0, score)), 1)


# ─── Main Composite Scorer (40 / 40 / 20) ────────────────────────────────────

def calculate_daily_composite_score(
    test1_score: Optional[float],
    test2_score: Optional[float],
    face_score: Optional[float],
) -> Dict[str, object]:
    """
    Combines three input scores with weights 40% / 40% / 20%.
    If face_score is missing, redistributes to 50% / 50%.
    Returns composite score (0–100), status, and recommendations.
    """

    # Determine weights
    if face_score is not None:
        w1, w2, w3 = 0.40, 0.40, 0.20
        composite = (
            (test1_score or 50.0) * w1
            + (test2_score or 50.0) * w2
            + face_score * w3
        )
    else:
        w1, w2 = 0.50, 0.50
        composite = (
            (test1_score or 50.0) * w1
            + (test2_score or 50.0) * w2
        )

    composite = round(max(0.0, min(100.0, composite)), 1)

    # ── Wellness Status ───────────────────────────────────────────────────────
    if composite >= 75:
        status = "Optimal Wellness"
    elif composite >= 55:
        status = "Mild Stress"
    elif composite >= 35:
        status = "Moderate Risk"
    else:
        status = "High Risk"

    # ── Recommendations ───────────────────────────────────────────────────────
    recommendations = _generate_recommendations(composite, test1_score, test2_score, face_score)

    return {
        "composite_score": composite,
        "wellness_status": status,
        "test1_score": test1_score,
        "test2_score": test2_score,
        "face_score": face_score,
        "weights_used": {
            "test1": w1 * 100,
            "test2": w2 * 100,
            "face": (w3 * 100) if face_score is not None else 0,
        },
        "recommendations": recommendations,
    }


def _generate_recommendations(
    composite: float,
    test1_score: Optional[float],
    test2_score: Optional[float],
    face_score: Optional[float],
) -> List[str]:
    """Generate actionable, context-aware recommendations."""
    recs = []

    if composite >= 75:
        recs += [
            "Excellent work! Your mental wellness is in great shape today.",
            "Keep journaling your positive experiences to reinforce good habits.",
            "Share your energy — reach out to a friend or colleague.",
        ]
    elif composite >= 55:
        recs += [
            "You're doing well overall — a few tweaks could push you higher.",
            "Try a 10-minute mindfulness session today.",
            "Drink more water and step outside for fresh air.",
        ]
    elif composite >= 35:
        recs += [
            "Today's score suggests moderate stress. Be gentle with yourself.",
            "Avoid overcommitting — it's okay to say no.",
            "Take a short walk, even 15 minutes can shift your mood.",
            "Consider reaching out to a counselor or trusted friend.",
        ]
    else:
        recs += [
            "Your score indicates significant distress today. Please prioritize yourself.",
            "Reach out to someone you trust — don't go through this alone.",
            "Take one small positive action: a glass of water, a stretch, a breath.",
            "If you feel overwhelmed, please contact a mental health helpline.",
        ]

    # Extra tips based on individual scores
    if test2_score is not None and test2_score < 40:
        recs.append("Your lifestyle indicators need attention — focus on sleep and physical activity.")
    if face_score is not None and face_score <= 30:
        recs.append("Your facial expression reflects sadness or anxiety. Try a short break away from screens.")
    if test1_score is not None and test1_score < 40:
        recs.append("Mental health questionnaire flags significant concerns — consider professional consultation.")

    return recs


# ─── Legacy function kept for backward compatibility ──────────────────────────

def calculate_multi_modal_score(
    text_emotion: str,
    survey_data: dict,
    face_emotion: Optional[str] = None,
) -> Dict[str, object]:
    """
    Legacy multi-modal scorer (kept for /api/checkin backward compat).
    Uses stress-based score (lower = better for stress map).
    """
    text_score = STRESS_SCORE_MAP.get(text_emotion, 5.0)

    sleep = survey_data.get("sleep", 7.0)
    if 7.0 <= sleep <= 9.0:
        sleep_stress = 2.0
    elif 5.0 <= sleep < 7.0:
        sleep_stress = 6.0
    else:
        sleep_stress = 9.0

    survey_stress = float(survey_data.get("stress", 5))
    energy = float(survey_data.get("energy", 5))
    motivation = float(survey_data.get("motivation", 5))
    social = float(survey_data.get("social_interaction", 5))

    energy_stress = 11.0 - energy
    motivation_stress = 11.0 - motivation
    social_stress = 11.0 - social

    survey_score = (survey_stress * 2.0 + sleep_stress + energy_stress + motivation_stress + social_stress) / 6.0

    if face_emotion:
        face_score = STRESS_SCORE_MAP.get(face_emotion, 5.0)
        final_score = (0.6 * text_score) + (0.3 * survey_score) + (0.1 * face_score)
    else:
        final_score = (0.65 * text_score) + (0.35 * survey_score)

    if final_score <= 3.5:
        wellness = "Optimal Wellness"
    elif final_score <= 6.0:
        wellness = "Moderate Stress"
    elif final_score <= 8.5:
        wellness = "High Stress"
    else:
        wellness = "Severe Burnout Risk"

    recommendations = []
    if wellness in ["High Stress", "Severe Burnout Risk"]:
        recommendations += [
            "Take a 10-minute mindful breathing break right now.",
            "Write a journal entry to offload your current thoughts.",
            "Schedule a short walk outdoors without your phone.",
            "Disconnect from work screens for at least an hour.",
        ]
    elif wellness == "Moderate Stress":
        recommendations += [
            "Try a light stretching session or light yoga.",
            "Reach out to a friend or family member for a quick chat.",
            "Hydrate and eat a nourishing meal.",
            "Listen to a relaxing ambient music playlist.",
        ]
    else:
        recommendations += [
            "Keep up the great work! Maintain your current routine.",
            "Consider writing down three things you are grateful for today.",
            "Try sharing some positive energy with a colleague.",
        ]

    if sleep < 6.0:
        recommendations.append("Prioritize getting to bed at least 30 minutes earlier tonight.")
    if social < 4.0:
        recommendations.append("Consider scheduling a call or coffee meet-up to reconnect socially.")

    return {
        "score": round(final_score, 2),
        "wellness_status": wellness,
        "recommendations": recommendations,
    }
