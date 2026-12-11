import json
from functools import lru_cache
from pathlib import Path
from typing import Dict

import joblib

from backend.app.ml.preprocessing import preprocess_text

BASE_DIR = Path(__file__).resolve().parents[3]
TRAINED_MODELS_DIR = BASE_DIR / "trained_models"
CATEGORY_MODEL_PATH = TRAINED_MODELS_DIR / "category_classifier.joblib"
EVALUATION_PATH = TRAINED_MODELS_DIR / "model_evaluation.json"

DEFAULT_CONFIDENCE_THRESHOLD = 0.55


@lru_cache(maxsize=1)
def _load_category_bundle() -> Dict:
    if not CATEGORY_MODEL_PATH.exists():
        from backend.app.ml.train_models import train_and_save_all_models
        train_and_save_all_models()
    return joblib.load(CATEGORY_MODEL_PATH)


def predict_category(
    title: str,
    description: str,
    confidence_threshold: float = DEFAULT_CONFIDENCE_THRESHOLD,
) -> Dict:
    """Predict civic complaint category and confidence without overriding user choice."""
    bundle = _load_category_bundle()
    pipeline = bundle["pipeline"]
    text = preprocess_text(f"{title} {description}")

    if not text:
        return {
            "predicted_category_name": None,
            "confidence": 0.0,
            "needs_manual_review": True,
            "model_version": bundle.get("model_version", "civictrack-tfidf-v1.0"),
            "probabilities": {},
        }

    probs = pipeline.predict_proba([text])[0]
    classes = list(pipeline.classes_)
    best_idx = int(probs.argmax())
    best_cat = str(classes[best_idx])
    confidence = round(float(probs[best_idx]), 4)

    return {
        "predicted_category_name": best_cat,
        "confidence": confidence,
        "needs_manual_review": confidence < confidence_threshold,
        "model_version": bundle.get("model_version", "civictrack-tfidf-v1.0"),
        "probabilities": {str(c): round(float(p), 4) for c, p in zip(classes, probs)},
    }


def get_model_evaluation_report() -> Dict:
    """Return saved training comparison metrics for Logistic Regression vs Naive Bayes."""
    if not EVALUATION_PATH.exists():
        from backend.app.ml.train_models import train_and_save_all_models
        return train_and_save_all_models()
    with open(EVALUATION_PATH, "r", encoding="utf-8") as f:
        return json.load(f)
