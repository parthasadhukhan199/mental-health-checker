import os
import pickle
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

# Sample training data for quick testing and training
data_samples = [
    ("Today I feel exhausted and I don't want to work.", "burnout"),
    ("I am totally burnt out and cannot concentrate.", "burnout"),
    ("Feelings of extreme fatigue and helplessness.", "burnout"),
    ("I feel so happy and excited about today!", "joy"),
    ("What a wonderful and peaceful day.", "joy"),
    ("I am so glad to spend time with friends.", "joy"),
    ("I am feeling very anxious about the exam.", "fear"),
    ("Worried and scared of what might happen next.", "fear"),
    ("I am extremely nervous and trembling.", "fear"),
    ("This makes me so angry and frustrated!", "anger"),
    ("I hate how things are turning out, it's annoying.", "anger"),
    ("Furious about the current situation.", "anger"),
    ("I'm feeling really sad and lonely today.", "sadness"),
    ("I want to cry and sleep all day.", "sadness"),
    ("Disappointed and down, feeling blue.", "sadness"),
    ("I feel constant pressure and stress at work.", "stress"),
    ("Overwhelmed by tasks and deadlines.", "stress"),
    ("So much stress, my shoulders are tense.", "stress"),
    ("I am just doing normal tasks.", "neutral"),
    ("Today is just a regular day, nothing special.", "neutral"),
    ("Reading a book and sitting quietly.", "neutral"),
]

def train_model(csv_path: str = None):
    print("Initializing model training...")
    if csv_path and os.path.exists(csv_path):
        print(f"Loading custom dataset from {csv_path}")
        df = pd.read_csv(csv_path)
        # Expecting 'text' and 'emotion' columns
        if 'text' not in df.columns or 'emotion' not in df.columns:
            raise ValueError("CSV must contain 'text' and 'emotion' columns.")
    else:
        print("Using built-in sample training dataset...")
        df = pd.DataFrame(data_samples, columns=["text", "emotion"])
        
    X = df["text"]
    y = df["emotion"]
    
    # Train-test split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.15, random_state=42)
    
    print("Vectorizing text data...")
    vectorizer = TfidfVectorizer(max_features=1000, stop_words="english")
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)
    
    print("Training Logistic Regression classifier...")
    model = LogisticRegression(class_weight="balanced")
    model.fit(X_train_vec, y_train)
    
    train_acc = model.score(X_train_vec, y_train)
    test_acc = model.score(X_test_vec, y_test)
    print(f"Training Accuracy: {train_acc:.2f}")
    print(f"Testing Accuracy: {test_acc:.2f}")
    
    output_path = os.path.join(os.path.dirname(__file__), "local_model.pkl")
    print(f"Saving model to {output_path}...")
    with open(output_path, "wb") as f:
        pickle.dump({
            "model": model,
            "vectorizer": vectorizer
        }, f)
    print("Model training completed successfully!")

if __name__ == "__main__":
    train_model()
