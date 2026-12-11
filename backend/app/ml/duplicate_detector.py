from datetime import datetime, timedelta
from typing import Dict, Optional

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy.orm import Session

from backend.app.ml.preprocessing import haversine_distance_meters, preprocess_text
from backend.app.models.complaint import Complaint, ComplaintStatus


DEFAULT_WINDOW_DAYS = 30
MAX_GEO_DISTANCE_METERS = 500.0
GEO_MATCH_SIMILARITY_THRESHOLD = 0.50
TEXT_ONLY_SIMILARITY_THRESHOLD = 0.72


def _has_valid_coords(lat: Optional[float], lon: Optional[float]) -> bool:
    if lat is None or lon is None:
        return False
    return not (float(lat) == 0.0 and float(lon) == 0.0)


def find_duplicate_complaint(
    db: Session,
    title: str,
    description: str,
    category_id: Optional[int],
    latitude: Optional[float],
    longitude: Optional[float],
    exclude_complaint_id: Optional[int] = None,
    window_days: int = DEFAULT_WINDOW_DAYS,
) -> Optional[Dict]:
    """Detect if a new complaint duplicates an active unresolved complaint."""
    incoming_text = preprocess_text(f"{title} {description}")
    if not incoming_text:
        return None

    cutoff = datetime.now() - timedelta(days=window_days)

    query = db.query(Complaint).filter(
        Complaint.duplicate_of_id.is_(None),
        Complaint.status.notin_([ComplaintStatus.RESOLVED, ComplaintStatus.REJECTED]),
        Complaint.created_at >= cutoff,
    )

    if category_id is not None:
        query = query.filter(Complaint.category_id == category_id)

    if exclude_complaint_id is not None:
        query = query.filter(Complaint.id != exclude_complaint_id)

    candidates = query.order_by(Complaint.created_at.asc(), Complaint.id.asc()).all()
    if not candidates:
        return None

    candidate_texts = [preprocess_text(f"{c.title} {c.description}") for c in candidates]
    valid_pairs = [(c, txt) for c, txt in zip(candidates, candidate_texts) if txt]
    if not valid_pairs:
        return None

    corpus = [txt for _, txt in valid_pairs] + [incoming_text]
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)
    tfidf_matrix = vectorizer.fit_transform(corpus)
    sims = cosine_similarity(tfidf_matrix[-1], tfidf_matrix[:-1])[0]

    incoming_has_gps = _has_valid_coords(latitude, longitude)
    best_match: Optional[Dict] = None
    best_score = -1.0

    for idx, (cand, _) in enumerate(valid_pairs):
        sim = float(sims[idx])
        cand_has_gps = _has_valid_coords(
            float(cand.latitude) if cand.latitude is not None else None,
            float(cand.longitude) if cand.longitude is not None else None,
        )

        distance_m: Optional[float] = None
        if incoming_has_gps and cand_has_gps:
            distance_m = haversine_distance_meters(
                float(latitude),
                float(longitude),
                float(cand.latitude),
                float(cand.longitude),
            )
            if distance_m > MAX_GEO_DISTANCE_METERS:
                continue
            threshold = GEO_MATCH_SIMILARITY_THRESHOLD
        else:
            threshold = TEXT_ONLY_SIMILARITY_THRESHOLD

        if sim >= threshold and sim > best_score:
            best_score = sim
            best_match = {
                "duplicate_complaint": cand,
                "similarity": round(sim, 4),
                "distance_meters": round(distance_m, 2) if distance_m is not None else None,
            }

    return best_match
