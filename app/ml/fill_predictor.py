"""
app/ml/fill_predictor.py
Load the trained fill-predictor model and expose predict_proba().

Inference Architecture
──────────────────────
Backend  (this file):  Random Forest pipeline loaded from fill_model.joblib
                       Best model by ROC-AUC (0.9397) on 5,000-row dataset.
                       Use for server-side predictions or batch scoring.

Frontend (App.tsx):    Zero-latency client-side inference using weights
                       extracted from a companion Logistic Regression model
                       (ROC-AUC ≈ 0.94). Weights are standardized with the
                       same scaler mean/scale used during training.
                       This avoids a backend round-trip for the UI badge.

To retrain and re-extract frontend weights:
    python -m app.ml.train_fill_predictor

Usage:
    from app.ml.fill_predictor import predict_proba, load_model

    prob = predict_proba(
        available_seats=3,
        enrolled_ratio=0.88,
        delta_enrolled_last_hour=2,
        hour_of_day=10,
        day_of_week=0,     # Sunday
    )
    print(f"Probability of filling within {X}h: {prob:.2%}")
"""

from __future__ import annotations
import warnings
from pathlib import Path
from typing import Union

import numpy as np
import joblib

MODEL_PATH = Path(__file__).parent / "models" / "fill_model.joblib"
FEATURES   = [
    "available_seats",
    "enrolled_ratio",
    "delta_enrolled_last_hour",
    "hour_of_day",
    "day_of_week",
]

_ARTIFACT = None     # module-level cache


def load_model(path: Union[str, Path] = MODEL_PATH) -> dict:
    """
    Load the joblib artifact from disk. Caches in module scope.

    Returns:
        {"model": sklearn_pipeline, "meta": dict, "features": list[str]}

    Raises:
        FileNotFoundError if the model file is missing.
    """
    global _ARTIFACT
    if _ARTIFACT is not None:
        return _ARTIFACT

    path = Path(path)
    if not path.exists():
        raise FileNotFoundError(
            f"Model not found at '{path}'. "
            "Run  python -m app.ml.train_fill_predictor  first."
        )

    _ARTIFACT = joblib.load(path)
    meta = _ARTIFACT.get("meta", {})
    print(
        f"[FillPredictor] Loaded '{meta.get('model_name', 'unknown')}' | "
        f"ROC-AUC={meta.get('roc_auc', '?')} | "
        f"predicts fill-up within {meta.get('x_hours', '?')}h"
    )
    return _ARTIFACT


def predict_proba(
    available_seats: int,
    enrolled_ratio: float,
    delta_enrolled_last_hour: int,
    hour_of_day: int,
    day_of_week: int,
    model_path: Union[str, Path] = MODEL_PATH,
) -> float:
    """
    Predict the probability that a section will become FULL within X hours.

    Parameters
    ----------
    available_seats           : int   — seats still open (e.g. 3)
    enrolled_ratio            : float — enrolled / total_seats, in [0, 1]
    delta_enrolled_last_hour  : int   — how many seats were taken in the last hour
    hour_of_day               : int   — current hour (0-23, 24h format)
    day_of_week               : int   — 0=Sunday … 6=Saturday

    Returns
    -------
    float : probability in [0.0, 1.0]
    """
    artifact = load_model(model_path)
    model    = artifact["model"]

    # Build a single-row feature matrix
    X = np.array([[
        available_seats,
        enrolled_ratio,
        delta_enrolled_last_hour,
        hour_of_day,
        day_of_week,
    ]])

    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        proba = model.predict_proba(X)[0, 1]

    return float(proba)


def predict_batch(records: list[dict], model_path: Union[str, Path] = MODEL_PATH) -> list[dict]:
    """
    Predict fill probability for a list of section dicts.

    Each dict must contain the keys in FEATURES.
    Returns the same list with an added 'fill_probability' key.

    Example input:
        [
            {"available_seats": 3, "enrolled_ratio": 0.88,
             "delta_enrolled_last_hour": 2, "hour_of_day": 10, "day_of_week": 0},
            ...
        ]
    """
    if not records:
        return []

    artifact = load_model(model_path)
    model    = artifact["model"]
    features = artifact.get("features", FEATURES)

    X = np.array([[r[f] for f in features] for r in records])

    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        probas = model.predict_proba(X)[:, 1]

    result = []
    for rec, prob in zip(records, probas):
        out = dict(rec)
        out["fill_probability"] = round(float(prob), 4)
        result.append(out)

    return result


def label_fill_risk(prob: float) -> str:
    """Return an Arabic risk label for display in the UI."""
    if prob >= 0.75:
        return "🔴 خطر الإغلاق قريب"
    elif prob >= 0.45:
        return "🟡 احتمال الإغلاق متوسط"
    else:
        return "🟢 متاح"


# ── Quick test ─────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    test_cases = [
        {"available_seats": 1,  "enrolled_ratio": 0.96, "delta_enrolled_last_hour": 3, "hour_of_day": 10, "day_of_week": 0},
        {"available_seats": 10, "enrolled_ratio": 0.60, "delta_enrolled_last_hour": 0, "hour_of_day": 15, "day_of_week": 3},
        {"available_seats": 3,  "enrolled_ratio": 0.88, "delta_enrolled_last_hour": 2, "hour_of_day": 9,  "day_of_week": 1},
    ]
    results = predict_batch(test_cases)
    for r in results:
        prob  = r["fill_probability"]
        label = label_fill_risk(prob)
        print(f"seats={r['available_seats']}  ratio={r['enrolled_ratio']}  →  {prob:.2%}  {label}")
