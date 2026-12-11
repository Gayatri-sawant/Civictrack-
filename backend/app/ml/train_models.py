import json
import os
import random
from pathlib import Path
from typing import Dict, List, Tuple

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline

from backend.app.ml.preprocessing import preprocess_text

BASE_DIR = Path(__file__).resolve().parents[3]
DATASETS_DIR = BASE_DIR / "datasets"
ORIGINAL_TRAIN_CSV = DATASETS_DIR / "original" / "bmc_train.csv"
TEXT_DATASET_CSV = DATASETS_DIR / "civic_complaints_text.csv"
TRAINED_MODELS_DIR = BASE_DIR / "trained_models"

MODEL_VERSION = "civictrack-tfidf-v1.0"

CATEGORY_TEMPLATES: Dict[str, List[Tuple[str, str]]] = {
    "Road": [
        ("Deep pothole on {loc}", "There is a dangerous {adj} pothole near {loc} causing traffic jams and vehicle damage."),
        ("Broken asphalt and road cave-in at {loc}", "The road surface at {loc} has caved in and needs urgent resurfacing."),
        ("Damaged footpath and uneven road near {loc}", "Pedestrians are tripping due to broken slabs and cracked pavement around {loc}."),
        ("Speed breaker damaged on {loc}", "Unmarked broken speed breaker and loose gravel near {loc} pose accident risk for two wheelers."),
        ("Road resurfacing pending at {loc}", "After digging for cables, the road at {loc} was never tarred and is full of mud and stones."),
        ("Sinkhole forming on main lane of {loc}", "A section of tarmac near {loc} is sinking rapidly and blocking one lane of traffic."),
        ("Missing manhole cover on road at {loc}", "Open roadside utility pit and broken road edge near {loc} is unsafe for commuters."),
        ("Cracked highway divider and road crater at {loc}", "Multiple craters along {loc} make ambulance and bus movement very difficult."),
    ],
    "Garbage": [
        ("Garbage pile uncollected near {loc}", "Municipal waste bins at {loc} have been overflowing for days with foul smell and stray dogs."),
        ("Overflowing dustbin and littering at {loc}", "Waste management van has not cleared the garbage heap near {loc} since last week."),
        ("Illegal dumping of construction debris at {loc}", "People are dumping plastic waste and rubble on the street corner near {loc}."),
        ("Dead animal and rotting garbage at {loc}", "Decomposing waste near {loc} is creating severe unhygienic conditions and mosquito breeding."),
        ("Irregular door to door waste pickup in {loc}", "Dry and wet household garbage is piling up outside apartments in {loc}."),
        ("Trash burning and overflowing skip at {loc}", "Accumulated refuse near {loc} is being burned daily causing stink and filth."),
        ("Market waste left uncleared at {loc}", "Vegetable scraps and spoiled waste from stalls at {loc} are rotting on the roadside."),
        ("Public bin broken and spilling waste at {loc}", "The community garbage container at {loc} is damaged and trash is scattered everywhere."),
    ],
    "Water": [
        ("No drinking water supply in {loc}", "Tap water supply in {loc} has been completely cut off for the past two days."),
        ("Main water pipeline burst near {loc}", "Thousands of liters of clean water are leaking from a ruptured pipe at {loc}."),
        ("Contaminated muddy water from taps in {loc}", "Drinking water supplied to homes in {loc} is yellowish, foul smelling, and unsafe."),
        ("Low water pressure in {loc}", "Residents of {loc} receive barely any water pressure during morning supply hours."),
        ("Leaking water valve at {loc}", "Continuous water leakage from the municipal junction valve near {loc} is wasting water."),
        ("Irregular municipal water timing in {loc}", "Water tankers are needed because pipeline supply to {loc} has become erratic."),
        ("Broken public water standpost at {loc}", "Community drinking water tap near {loc} is broken and gushing continuously."),
        ("Sewage mixing with water line in {loc}", "Suspected cross-contamination in the drinking water pipeline serving {loc}."),
    ],
    "Drainage": [
        ("Blocked stormwater drain overflowing at {loc}", "Dirty drain water is flooding the street and entering shops near {loc}."),
        ("Sewer line choke and backflow in {loc}", "Clogged underground sewage chamber at {loc} is causing filthy water backup."),
        ("Rainwater logging and flooded street at {loc}", "Due to choked storm drains, knee-deep water accumulates at {loc} after rain."),
        ("Open gutter emitting foul stench near {loc}", "Uncovered drainage channel at {loc} is choked with silt and plastic waste."),
        ("Overflowing septic manhole in {loc}", "Raw sewage is spilling onto the road from an overflowing manhole at {loc}."),
        ("Broken drain slab at {loc}", "Collapsed concrete cover over the roadside nallah near {loc} needs immediate replacement."),
        ("Stagnant drain water breeding mosquitoes at {loc}", "Blocked culvert near {loc} has stagnant black water around residential buildings."),
        ("Drainage desilting not done before monsoon at {loc}", "Silted gutter along {loc} overflows every evening onto the footpath."),
    ],
    "Streetlight": [
        ("Streetlights not working on {loc}", "All LED streetlights along {loc} have been off for nights leaving the stretch pitch dark."),
        ("Broken electric pole and hanging wires at {loc}", "A streetlight pole near {loc} is tilted with exposed live cables."),
        ("Flickering street lamp near {loc}", "The street light outside {loc} flickers continuously and goes dark at midnight."),
        ("Dark blind spot without street lighting at {loc}", "Safety risk for women and pedestrians because street lamps at {loc} are fused."),
        ("High mast tower light out at {loc}", "The junction floodlight mast at {loc} has stopped working since three days."),
        ("Short circuit sparks in streetlight box at {loc}", "Feeder pillar for street lights near {loc} is sparking during damp weather."),
        ("Daytime burning streetlights in {loc}", "Streetlights at {loc} remain switched on all afternoon due to faulty timer."),
        ("Damaged lamp post after vehicle hit at {loc}", "Street lighting fixture at {loc} fell down and needs urgent repair."),
    ],
    "Pollution": [
        ("Severe air pollution and toxic smoke near {loc}", "Factories and workshops near {loc} are releasing black smoke and chemical fumes."),
        ("Loud construction noise at night in {loc}", "Heavy drilling and generator noise at {loc} continues past midnight violating norms."),
        ("Illegal burning of plastic and tyres at {loc}", "Thick acrid smoke from open waste burning near {loc} is causing breathing issues."),
        ("Dust pollution from uncovered construction site at {loc}", "Fine cement and excavation dust from {loc} is blanketing nearby homes."),
        ("Industrial chemical discharge into stream near {loc}", "Untreated colored effluent is being dumped into the local nullah at {loc}."),
        ("Diesel generator smoke and noise hazard in {loc}", "Commercial complex at {loc} runs noisy exhaust generators without chimney height."),
        ("Foul chemical odor from factory unit at {loc}", "Residents near {loc} suffer headaches and eye irritation from pungent emissions."),
        ("Excessive loudspeaker noise pollution near {loc}", "Continuous high decibel sound from commercial event space at {loc}."),
    ],
}

LOCALITIES = [
    "Colaba Market", "Andheri West Station Road", "Dadar TT Circle", "Bandra Linking Road",
    "Malad West Link Road", "Kurla Station East", "Borivali IC Colony", "Ghatkopar LBS Marg",
    "Powai Hiranandani", "Chembur Naka", "Goregaon Film City Road", "Vile Parle East",
    "Mulund Check Naka", "Kandivali Thakur Village", "Sion Hospital Junction", "Narhe Main Road",
    "Kothrud Depot", "Shivajinagar Bus Stand", "Hadapsar Magarpatta", "Wakad Chowk",
]

PRIORITY_CUES: Dict[str, List[Tuple[str, str]]] = {
    "HIGH": [
        ("URGENT: ", " Immediate safety hazard causing accidents, electrocution risk, hospital access blockage, or major flooding. Needs emergency action today."),
        ("Critical emergency: ", " Severe public health danger affecting hundreds of residents, children, and elderly. Please dispatch team immediately."),
        ("Hazardous situation: ", " Live risk of injury, collapse, toxic exposure, or sewage contamination requiring top priority response."),
        ("Major breakdown: ", " Main artery completely blocked and emergency vehicles cannot pass."),
    ],
    "MEDIUM": [
        ("", " Issue has persisted for several days and is causing daily inconvenience to commuters and residents."),
        ("Repeated issue: ", " Local residents are facing regular disruption and request timely municipal repair this week."),
        ("", " Problem is worsening gradually and requires scheduled inspection and repair by the department."),
        ("Pending complaint: ", " Needs proper cleanup and maintenance before the situation escalates."),
    ],
    "LOW": [
        ("Minor request: ", " Small localized issue causing minor inconvenience, kindly schedule routine maintenance when available."),
        ("", " Low impact cosmetic or minor maintenance issue noticed during morning walk."),
        ("Routine check: ", " Minor repair needed in corner lane, no immediate safety hazard at present."),
        ("", " Please add this minor issue to the regular weekly maintenance roster."),
    ],
}


def compute_bmc_severity_priors() -> Dict[str, Dict[str, float]]:
    """Read empirical severity distribution from bmc_train.csv if available."""
    if not ORIGINAL_TRAIN_CSV.exists():
        return {}
    df = pd.read_csv(
        ORIGINAL_TRAIN_CSV,
        usecols=["complaint_category", "severity"],
        nrows=200000,
    )
    mapping = {
        "Pothole / Road Damage": "Road",
        "Solid Waste / Garbage": "Garbage",
        "Water Supply Disruption": "Water",
        "Water Leakage / Pipe Burst": "Water",
        "Drainage Overflow / Flooding": "Drainage",
        "Street Light Failure": "Streetlight",
        "Noise / Air Pollution": "Pollution",
    }
    df = df[df["complaint_category"].isin(mapping.keys())].copy()
    df["ct_category"] = df["complaint_category"].map(mapping)
    df["ct_priority"] = df["severity"].replace({
        "Critical": "HIGH",
        "High": "HIGH",
        "Medium": "MEDIUM",
        "Low": "LOW",
    })
    priors: Dict[str, Dict[str, float]] = {}
    for cat, group in df.groupby("ct_category"):
        counts = group["ct_priority"].value_counts(normalize=True).to_dict()
        priors[str(cat)] = {k: round(float(v), 4) for k, v in counts.items()}
    return priors


def generate_text_dataset(samples_per_category: int = 400, seed: int = 42) -> pd.DataFrame:
    """Generate a balanced, realistic civic complaint text dataset for training & benchmarking."""
    rng = random.Random(seed)
    rows = []
    adjectives = ["huge", "deep", "wide", "crumbling", "flooded", "broken", "severe", "persistent"]

    for category, templates in CATEGORY_TEMPLATES.items():
        for i in range(samples_per_category):
            title_tmpl, desc_tmpl = templates[i % len(templates)]
            loc = rng.choice(LOCALITIES)
            adj = rng.choice(adjectives)
            priority = rng.choices(["HIGH", "MEDIUM", "LOW"], weights=[0.32, 0.42, 0.26], k=1)[0]
            prefix, suffix = rng.choice(PRIORITY_CUES[priority])

            title = f"{prefix}{title_tmpl.format(loc=loc, adj=adj)}".strip()
            description = f"{desc_tmpl.format(loc=loc, adj=adj)}{suffix}".strip()

            # Add realistic cross-topic phrasing on a small fraction for non-trivial separation
            if rng.random() < 0.12:
                extra_notes = [
                    " Nearby ward office was informed verbally.",
                    " Monsoon weather is making the spot worse.",
                    " Photos and GPS pin are attached for inspection.",
                    " Local residents association requests prompt update.",
                ]
                description += rng.choice(extra_notes)

            rows.append({
                "title": title,
                "description": description,
                "combined_text": preprocess_text(f"{title} {description}"),
                "category": category,
                "priority": priority,
            })

    df = pd.DataFrame(rows)
    TEXT_DATASET_CSV.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(TEXT_DATASET_CSV, index=False)
    return df


def _benchmark_text_models(
    df: pd.DataFrame,
    target_col: str,
) -> Tuple[Pipeline, Dict]:
    """Compare TF-IDF + LogisticRegression vs TF-IDF + MultinomialNB and return the winner."""
    X_train, X_test, y_train, y_test = train_test_split(
        df["combined_text"],
        df[target_col],
        test_size=0.2,
        random_state=42,
        stratify=df[target_col],
    )

    candidates = {
        "logistic_regression": Pipeline([
            ("tfidf", TfidfVectorizer(ngram_range=(1, 2), min_df=2, max_features=8000, sublinear_tf=True)),
            ("clf", LogisticRegression(max_iter=1000, C=2.0)),
        ]),
        "naive_bayes": Pipeline([
            ("tfidf", TfidfVectorizer(ngram_range=(1, 2), min_df=2, max_features=8000, sublinear_tf=True)),
            ("clf", MultinomialNB(alpha=0.5)),
        ]),
    }

    metrics: Dict[str, Dict] = {}
    best_name = ""
    best_score = -1.0
    best_model = None

    for name, pipeline in candidates.items():
        pipeline.fit(X_train, y_train)
        preds = pipeline.predict(X_test)
        acc = float(accuracy_score(y_test, preds))
        f1_w = float(f1_score(y_test, preds, average="weighted"))
        f1_m = float(f1_score(y_test, preds, average="macro"))
        report = classification_report(y_test, preds, output_dict=True)
        metrics[name] = {
            "accuracy": round(acc, 4),
            "f1_weighted": round(f1_w, 4),
            "f1_macro": round(f1_m, 4),
            "per_class": {
                k: {
                    "precision": round(v["precision"], 4),
                    "recall": round(v["recall"], 4),
                    "f1-score": round(v["f1-score"], 4),
                }
                for k, v in report.items()
                if isinstance(v, dict) and "f1-score" in v
            },
        }
        if f1_w > best_score:
            best_score = f1_w
            best_name = name
            best_model = pipeline

    # Refit winning pipeline on full dataset for production inference
    best_model.fit(df["combined_text"], df[target_col])
    summary = {
        "selected_model": best_name,
        "candidates": metrics,
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "total_samples": int(len(df)),
    }
    return best_model, summary


def train_and_save_all_models() -> Dict:
    """Train category & priority models, compare LR vs NB, and persist to trained_models/."""
    TRAINED_MODELS_DIR.mkdir(parents=True, exist_ok=True)
    bmc_priors = compute_bmc_severity_priors()
    df = generate_text_dataset(samples_per_category=400, seed=42)

    cat_model, cat_summary = _benchmark_text_models(df, "category")
    prio_model, prio_summary = _benchmark_text_models(df, "priority")

    joblib.dump(
        {"pipeline": cat_model, "model_version": MODEL_VERSION, "classes": list(cat_model.classes_)},
        TRAINED_MODELS_DIR / "category_classifier.joblib",
    )
    joblib.dump(
        {"pipeline": prio_model, "model_version": MODEL_VERSION, "classes": list(prio_model.classes_)},
        TRAINED_MODELS_DIR / "priority_classifier.joblib",
    )

    evaluation = {
        "model_version": MODEL_VERSION,
        "dataset_path": str(TEXT_DATASET_CSV),
        "bmc_severity_priors_sample": bmc_priors,
        "category_classification": cat_summary,
        "priority_classification": prio_summary,
    }
    with open(TRAINED_MODELS_DIR / "model_evaluation.json", "w", encoding="utf-8") as f:
        json.dump(evaluation, f, indent=2)

    return evaluation


if __name__ == "__main__":
    result = train_and_save_all_models()
    print(json.dumps({
        "model_version": result["model_version"],
        "category_selected": result["category_classification"]["selected_model"],
        "category_candidates": {
            k: {"accuracy": v["accuracy"], "f1_weighted": v["f1_weighted"]}
            for k, v in result["category_classification"]["candidates"].items()
        },
        "priority_selected": result["priority_classification"]["selected_model"],
        "priority_candidates": {
            k: {"accuracy": v["accuracy"], "f1_weighted": v["f1_weighted"]}
            for k, v in result["priority_classification"]["candidates"].items()
        },
    }, indent=2))
