import os
import pickle
from dotenv import load_dotenv

load_dotenv()

TEXT_MODEL_SOURCE = os.getenv("TEXT_MODEL_SOURCE", "huggingface").lower()

# Hugging Face Pipeline setup (lazy loading)
_hf_pipeline = None

# Custom Local Model setup (lazy loading)
_local_model = None
_local_vectorizer = None

def get_hf_pipeline():
    global _hf_pipeline
    if _hf_pipeline is None:
        from transformers import pipeline
        # Using a popular fine-tuned emotion classification model
        # Output classes: sadness, joy, love, anger, fear, surprise
        _hf_pipeline = pipeline("text-classification", model="bhadresh-savani/distilbert-base-uncased-emotion", top_k=None)
    return _hf_pipeline

def load_local_model():
    global _local_model, _local_vectorizer
    if _local_model is None:
        model_path = os.path.join(os.path.dirname(__file__), "local_model.pkl")
        if not os.path.exists(model_path):
            raise FileNotFoundError("Local trained model 'local_model.pkl' not found. Please run the training script first.")
        with open(model_path, "rb") as f:
            data = pickle.load(f)
            _local_model = data["model"]
            _local_vectorizer = data["vectorizer"]
    return _local_model, _local_vectorizer

# Map default classes to our desired mental health categories if needed
CLASS_MAPPING = {
    "sadness": "Sad",
    "joy": "Happy",
    "love": "Happy",
    "anger": "Angry",
    "fear": "Anxious",
    "surprise": "Neutral",
    "neutral": "Neutral",
    "stress": "Stress",
    "burnout": "Burnout Risk"
}

def analyze_text_sentiment(text: str) -> dict:
    """
    Analyzes input text and returns dominant emotion, confidence, and burnout risk indicator.
    """
    # Quick Check for Emergency Keywords
    emergency_keywords = ["hurt myself", "suicide", "end my life", "kill myself", "want to die"]
    if any(keyword in text.lower() for keyword in emergency_keywords):
        return {
            "emotion": "Burnout Risk",
            "confidence": 1.0,
            "burnout_risk": True,
            "emergency_trigger": True
        }

    if TEXT_MODEL_SOURCE == "local":
        try:
            model, vectorizer = load_local_model()
            text_vec = vectorizer.transform([text])
            probabilities = model.predict_proba(text_vec)[0]
            classes = model.classes_
            
            # Find max probability class
            max_idx = probabilities.argmax()
            raw_emotion = classes[max_idx]
            confidence = float(probabilities[max_idx])
            
            emotion = CLASS_MAPPING.get(raw_emotion, raw_emotion)
            burnout_risk = emotion in ["Burnout Risk", "Stress", "Sad", "Anxious"] and confidence > 0.6
            
            return {
                "emotion": emotion,
                "confidence": confidence,
                "burnout_risk": burnout_risk,
                "emergency_trigger": False
            }
        except Exception as e:
            print(f"Error loading local model, falling back to HuggingFace: {e}")
            # Fall back to huggingface
    
    # HuggingFace pipeline route
    try:
        pipeline_fn = get_hf_pipeline()
        predictions = pipeline_fn(text)[0]
        # Sort by score descending
        sorted_preds = sorted(predictions, key=lambda x: x["score"], reverse=True)
        top_pred = sorted_preds[0]
        raw_emotion = top_pred["label"]
        confidence = float(top_pred["score"])
        
        emotion = CLASS_MAPPING.get(raw_emotion, raw_emotion)
        burnout_risk = emotion in ["Burnout Risk", "Stress", "Sad", "Anxious"] and confidence > 0.6
        
        return {
            "emotion": emotion,
            "confidence": confidence,
            "burnout_risk": burnout_risk,
            "emergency_trigger": False
        }
    except Exception as e:
        # Final fallback to standard rule-based heuristic
        print(f"Error in HuggingFace inference: {e}")
        text_lower = text.lower()
        if "exhausted" in text_lower or "tired" in text_lower or "burnout" in text_lower:
            return {"emotion": "Burnout Risk", "confidence": 0.8, "burnout_risk": True, "emergency_trigger": False}
        elif "happy" in text_lower or "great" in text_lower or "good" in text_lower:
            return {"emotion": "Happy", "confidence": 0.8, "burnout_risk": False, "emergency_trigger": False}
        else:
            return {"emotion": "Neutral", "confidence": 0.5, "burnout_risk": False, "emergency_trigger": False}
