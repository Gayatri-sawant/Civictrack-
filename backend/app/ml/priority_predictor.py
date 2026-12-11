from functools import lru_cache
from pathlib import Path
from typing import Dict

import joblib

from backend.app.ml.preprocessing import preprocess_text
from backend.app.models.complaint import ComplaintPriority

BASE_DIR = Path(__file__).resolve().parents[3]
PRIORITY_MODEL_PATH = BASE_DIR / "trained_models" / "priority_classifier.joblib"


@lru_cache(maxsize=1)
def _load_priority_bundle() -> Dict:
    if not PRIORITY_MODEL_PATH.exists():
        from backend.app.ml.train_models import train_and_save_all_models
        train_and_save_all_models()
    return joblib.load(PRIORITY_MODEL_PATH)


def predict_priority(title: str, description: str) -> Dict:
    """Predict complaint priority (HIGH / MEDIUM / LOW) from title & description."""
    bundle = _load_priority_bundle()
    pipeline = bundle["pipeline"]
    text = preprocess_text(f"{title} {description}")

    if not text:
        return {
            "predicted_priority": ComplaintPriority.MEDIUM,
            "confidence": 0.0,
            "model_version": bundle.get("model_version", "civictrack-tfidf-v1.0"),
            "probabilities": {},
        }

    probs = pipeline.predict_proba([text])[0]
    classes = list(pipeline.classes_)
    best_idx = int(probs.argmax())
    best_label = str(classes[best_idx]).upper()
    confidence = round(float(probs[best_idx]), 4)

    return {
        "predicted_priority": ComplaintPriority(best_label),
        "confidence": confidence,
        "model_version": bundle.get("model_version", "civictrack-tfidf-v1.0"),
        "probabilities": {str(c): round(float(p), 4) for c, p in zip(classes, probs)},
    }
