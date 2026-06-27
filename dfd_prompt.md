You can use the prompt below with any text-to-diagram AI (like Eraser.io, Napkin.ai, Mermaid, or ChatGPT) to generate a complete Data Flow Diagram (DFD) and Architecture diagram for your project. 

Just copy and paste the text between the dashed lines below into your diagram tool:

---------------------------------------------------------------------------

**Role:** You are an expert software architect. 
**Task:** Generate a comprehensive Data Flow Diagram (DFD) and System Architecture diagram for a "Mental Health Diagnostic Platform" based on the system description below. 

### System Overview
The application is a full-stack mental health tracking and diagnostic platform. It consists of a React (Vite) frontend, a FastAPI (Python) backend, and a MongoDB database. It uses Machine Learning (Random Forest, DeepFace) and NLP to analyze user inputs across multiple modalities (questionnaires, facial expressions, and text journals) to compute daily wellness scores and 30-day diagnoses.

### Key Components & Entities
1. **Client / Frontend (React App)**
   - **Auth UI:** Login, Register, Anonymous access.
   - **Check-in UI:** Takes Test 1 (PHQ-9 style) and Test 2 (Lifestyle).
   - **Webcam UI:** Captures user's face for emotion analysis.
   - **Journal UI:** Accepts free-text entries.
   - **Dashboard:** Displays daily composite scores, 30-day reports, and trends.

2. **API Gateway / Backend Controllers (FastAPI)**
   - `auth.py`: Handles JWT generation and password hashing.
   - `main.py`: Routes all API traffic.

3. **Core Backend Services (Python)**
   - `dataset_model_service.py`: Uses Scikit-Learn (Random Forest/Logistic Regression/Gradient Boosting) trained on a mental health dataset to predict risk levels from Test 1.
   - `recommendation_service.py`: Contains algorithms to calculate Test 2 scores and compute a weighted Daily Composite Score (40% Test 1, 40% Test 2, 20% Face).
   - `face_service.py`: Uses the `deepface` library (TensorFlow/Keras/RetinaFace) to analyze base64 images and extract dominant emotions (Happy, Sad, Angry, etc.).
   - `sentiment_service.py`: Uses NLP transformers to analyze journal text for sentiment and burnout risk.

4. **Database (MongoDB)**
   - Collections: `users`, `test1_responses`, `test2_responses`, `face_analysis`, `daily_scores`, `journal_entries`, `recommendations`.

### Data Flow Steps
1. **Authentication:** 
   - User submits credentials -> Backend `auth.py` validates -> Reads/Writes to `users` collection -> Returns JWT to Frontend.
2. **Diagnostic Test 1 (Psychological):** 
   - Frontend sends questionnaire answers -> Backend passes to `dataset_model_service.py` -> ML Model predicts risk (0-100) -> Saves to `test1_responses` collection.
3. **Diagnostic Test 2 (Lifestyle):** 
   - Frontend sends lifestyle data (sleep, stress) -> Backend passes to `recommendation_service.py` -> Computes score -> Saves to `test2_responses` collection.
4. **Facial Emotion Analysis:** 
   - Frontend captures Base64 Image -> Backend passes to `face_service.py` -> DeepFace AI predicts dominant emotion -> Saves to `face_analysis` collection.
5. **Daily Composite Scoring:** 
   - Frontend requests Daily Score -> Backend aggregates today's Test 1, Test 2, and Face scores -> `recommendation_service.py` calculates the weighted average -> Saves to `daily_scores` collection -> Returns results.
6. **Journaling & NLP:** 
   - Frontend sends text -> Backend passes to `sentiment_service.py` -> NLP evaluates sentiment -> Saves to `journal_entries` collection -> Returns instant suggestions.
7. **Dashboard & 30-Day Reporting:** 
   - Frontend requests metrics -> Backend queries last 30 days from `daily_scores`, `face_analysis`, and `journal_entries` -> Computes trends and long-term diagnosis -> Returns payload to render charts.

**Output Requirements:**
Please generate the code/markup for a visual diagram (e.g., Mermaid.js, PlantUML, or Eraser syntax) that accurately maps out these actors, services, databases, and the directional flow of data between them.

---------------------------------------------------------------------------
