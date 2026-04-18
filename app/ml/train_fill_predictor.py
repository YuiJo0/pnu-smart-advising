"""
app/ml/train_fill_predictor.py  —  Training Pipeline
يُدرّب binary classifier للتنبؤ بامتلاء الشعبة خلال X_HOURS ساعات.

المخرجات:
    models/fill_model.joblib
    results/performance_report.json
    results/confusion_matrix.png

الاستخدام:
    python -m app.ml.train_fill_predictor
"""

import json
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from pathlib import Path
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, classification_report, confusion_matrix, ConfusionMatrixDisplay,
)
import joblib

# ── Config ─────────────────────────────────────────────────────────────────────
X_HOURS     = 6
RANDOM_SEED = 42
N_SYNTHETIC = 5_000

ML_DIR      = Path(__file__).parent
MODEL_PATH  = ML_DIR / "models"  / "fill_model.joblib"
RESULTS_DIR = ML_DIR / "results"
REPORT_PATH = RESULTS_DIR / "performance_report.json"
CM_PATH     = RESULTS_DIR / "confusion_matrix.png"
DATA_PATH   = ML_DIR / "data" / "section_events.csv"

FEATURES = [
    "available_seats",
    "enrolled_ratio",
    "delta_enrolled_last_hour",
    "hour_of_day",
    "day_of_week",
]

# ══════════════════════════════════════════════════════════════════════════════
# 1) Data Pipeline
# ══════════════════════════════════════════════════════════════════════════════

def make_synthetic_dataset(n=N_SYNTHETIC, seed=RANDOM_SEED):
    """يُولّد dataset اصطناعي واقعي يحاكي أنماط تسجيل الطالبات في PNU."""
    rng = np.random.default_rng(seed)
    total_seats     = rng.integers(20, 50, size=n)
    enrolled_ratio  = rng.beta(2.5, 1.8, size=n).clip(0.30, 0.99)
    available_seats = np.round((1 - enrolled_ratio) * total_seats).astype(int).clip(0, 30)
    delta           = rng.integers(0, 8, size=n)
    hour_of_day     = rng.integers(7, 22, size=n)
    day_of_week     = rng.integers(0, 5, size=n)

    log_odds = (
        -3.2
        + (-0.40) * available_seats
        + 3.10    * enrolled_ratio
        + 0.60    * delta
        + 0.07    * (hour_of_day - 7)
        + 0.20    * (day_of_week == 0)
        + rng.normal(0, 0.5, size=n)
    )
    prob  = 1 / (1 + np.exp(-log_odds))
    label = rng.binomial(1, prob)

    df = pd.DataFrame({
        "available_seats":          available_seats,
        "enrolled_ratio":           enrolled_ratio.round(4),
        "delta_enrolled_last_hour": delta,
        "hour_of_day":              hour_of_day,
        "day_of_week":              day_of_week,
        "label":                    label,
    })
    print(f"[data] Generated {n:,} synthetic rows | fill-rate={label.mean():.2%}")
    return df


def load_data():
    """يحمّل البيانات الحقيقية (>= 200 صف) أو يُولّد synthetic."""
    if DATA_PATH.exists():
        df = pd.read_csv(DATA_PATH)
        missing = set(FEATURES + ["label"]) - set(df.columns)
        if missing:
            print(f"[data] Missing columns {missing} → synthetic")
            return make_synthetic_dataset()
        if len(df) < 200:
            print(f"[data] Only {len(df)} rows — too small → synthetic")
            return make_synthetic_dataset()
        print(f"[data] Loaded: {len(df):,} rows | fill-rate={df['label'].mean():.2%}")
        return df
    print("[data] No CSV found → synthetic")
    return make_synthetic_dataset()


def validate_data(df):
    """تنظيف وتحقق: duplicates، nulls، نطاقات."""
    before = len(df)
    df = df.drop_duplicates()
    df = df.dropna(subset=FEATURES + ["label"])
    df = df[df["available_seats"] >= 0]
    df = df[df["enrolled_ratio"].between(0, 1)]
    df = df[df["label"].isin([0, 1])]
    after = len(df)
    if before != after:
        print(f"[data] Cleaned: {before:,} → {after:,} rows ({before-after} removed)")
    print(f"[data] Final: {after:,} rows | fill-rate={df['label'].mean():.2%}")
    return df.reset_index(drop=True)


# ══════════════════════════════════════════════════════════════════════════════
# 2) Evaluation
# ══════════════════════════════════════════════════════════════════════════════

def evaluate(name, model, X_test, y_test):
    y_pred  = model.predict(X_test)
    y_proba = model.predict_proba(X_test)[:, 1]

    acc     = accuracy_score(y_test, y_pred)
    prec    = precision_score(y_test, y_pred, zero_division=0)
    rec     = recall_score(y_test, y_pred, zero_division=0)
    f1      = f1_score(y_test, y_pred, zero_division=0)
    roc_auc = roc_auc_score(y_test, y_proba)
    cm      = confusion_matrix(y_test, y_pred).tolist()
    report  = classification_report(y_test, y_pred,
                  target_names=["Not Full", "Full"], output_dict=True)

    print(f"\n{'─'*50}")
    print(f"  {name}")
    print(f"  Accuracy  : {acc:.4f}")
    print(f"  Precision : {prec:.4f}")
    print(f"  Recall    : {rec:.4f}")
    print(f"  F1-score  : {f1:.4f}")
    print(f"  ROC-AUC   : {roc_auc:.4f}")
    print(classification_report(y_test, y_pred, target_names=["Not Full", "Full"]))

    return {"name": name, "accuracy": acc, "precision": prec,
            "recall": rec, "f1": f1, "roc_auc": roc_auc,
            "confusion_matrix": cm, "classification_report": report,
            "model": model}


# ══════════════════════════════════════════════════════════════════════════════
# 3) Save Results
# ══════════════════════════════════════════════════════════════════════════════

def save_confusion_matrix(best, X_test, y_test, path):
    y_pred = best["model"].predict(X_test)
    cm     = confusion_matrix(y_test, y_pred)

    fig, ax = plt.subplots(figsize=(6, 5))
    ConfusionMatrixDisplay(confusion_matrix=cm,
                           display_labels=["Not Full", "Full"]).plot(
        ax=ax, colorbar=True, cmap="Purples")
    ax.set_title(
        f"Confusion Matrix — {best['name']}\n"
        f"Accuracy={best['accuracy']:.3f}  F1={best['f1']:.3f}  ROC-AUC={best['roc_auc']:.3f}",
        fontsize=11, pad=12)
    plt.tight_layout()
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path, dpi=150)
    plt.close(fig)
    print(f"[save] confusion_matrix.png → {path}")


def _clean(v):
    if isinstance(v, (np.floating, np.integer)): return float(v)
    if isinstance(v, np.ndarray): return v.tolist()
    if isinstance(v, dict): return {k: _clean(vv) for k, vv in v.items()}
    if isinstance(v, list): return [_clean(i) for i in v]
    return v


def save_performance_report(best, cv_scores, lr, rf, n_train, n_test, path):
    report = {
        "model_name": best["name"],
        "features":   FEATURES,
        "x_hours":    X_HOURS,
        "dataset": {"n_train": n_train, "n_test": n_test, "n_total": n_train + n_test},
        "test_metrics": {
            "accuracy":  round(float(best["accuracy"]),  4),
            "precision": round(float(best["precision"]), 4),
            "recall":    round(float(best["recall"]),    4),
            "f1_score":  round(float(best["f1"]),        4),
            "roc_auc":   round(float(best["roc_auc"]),   4),
        },
        "cross_validation": {
            "strategy": "StratifiedKFold(5)", "scoring": "roc_auc",
            "mean":     round(float(cv_scores.mean()), 4),
            "std":      round(float(cv_scores.std()),  4),
            "scores":   [round(float(s), 4) for s in cv_scores],
        },
        "confusion_matrix": best["confusion_matrix"],
        "classification_report": _clean(best["classification_report"]),
        "all_models": {
            "logistic_regression": {
                "accuracy": round(float(lr["accuracy"]), 4),
                "f1":       round(float(lr["f1"]),       4),
                "roc_auc":  round(float(lr["roc_auc"]),  4),
            },
            "random_forest": {
                "accuracy": round(float(rf["accuracy"]), 4),
                "f1":       round(float(rf["f1"]),       4),
                "roc_auc":  round(float(rf["roc_auc"]),  4),
            },
        },
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print(f"[save] performance_report.json → {path}")
    return report


# ══════════════════════════════════════════════════════════════════════════════
# 4) Training Pipeline  (main entry point)
# ══════════════════════════════════════════════════════════════════════════════

def train():
    print(f"\n{'='*55}")
    print("  PNU Section Fill Predictor — Training Pipeline")
    print(f"  Predict fill-up within {X_HOURS}h")
    print(f"{'='*55}\n")

    # Data
    df = validate_data(load_data())
    X, y = df[FEATURES], df["label"]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=RANDOM_SEED, stratify=y)
    print(f"\n[split] Train: {len(X_train):,} | Test: {len(X_test):,}")

    # Smoke test
    print("[check] Smoke test on 100-row subset...")
    sm_X = StandardScaler().fit_transform(X_train.iloc[:100])
    LogisticRegression(max_iter=200).fit(sm_X, y_train.iloc[:100])
    print("[check] ✅ Passed")

    # Logistic Regression
    print("\n[train] Logistic Regression...")
    lr_pipe = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(max_iter=1000, class_weight="balanced",
                                   random_state=RANDOM_SEED, C=1.0)),
    ])
    lr_pipe.fit(X_train, y_train)
    lr_res = evaluate("Logistic Regression", lr_pipe, X_test, y_test)

    # Random Forest
    print("\n[train] Random Forest...")
    rf_pipe = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", RandomForestClassifier(n_estimators=200, max_depth=8,
                                       min_samples_leaf=10, class_weight="balanced",
                                       random_state=RANDOM_SEED, n_jobs=-1)),
    ])
    rf_pipe.fit(X_train, y_train)
    rf_res = evaluate("Random Forest", rf_pipe, X_test, y_test)

    # Best model
    best = max([lr_res, rf_res], key=lambda r: r["roc_auc"])
    print(f"\n✅ Best: {best['name']}  ROC-AUC={best['roc_auc']:.4f}  F1={best['f1']:.4f}")

    # Cross-validation
    print("\n[cv] 5-fold cross-validation...")
    cv_scores = cross_val_score(
        best["model"], X, y,
        cv=StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_SEED),
        scoring="roc_auc", n_jobs=-1)
    print(f"   CV ROC-AUC: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")
    print(f"   Per-fold:   {[round(s,4) for s in cv_scores]}")

    # Save model
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    meta = {
        "model_name": best["name"], "features": FEATURES, "x_hours": X_HOURS,
        "accuracy":   round(float(best["accuracy"]),  4),
        "precision":  round(float(best["precision"]), 4),
        "recall":     round(float(best["recall"]),    4),
        "f1":         round(float(best["f1"]),        4),
        "roc_auc":    round(float(best["roc_auc"]),   4),
        "cv_roc_auc": round(float(cv_scores.mean()),  4),
        "cv_std":     round(float(cv_scores.std()),   4),
    }
    joblib.dump({"model": best["model"], "meta": meta, "features": FEATURES},
                MODEL_PATH, compress=3)
    print(f"\n💾 Model → {MODEL_PATH}")

    # Save results files
    save_confusion_matrix(best, X_test, y_test, CM_PATH)
    save_performance_report(best, cv_scores, lr_res, rf_res,
                            len(X_train), len(X_test), REPORT_PATH)

    print(f"\n{'='*55}")
    print(f"  Done. Files saved:")
    print(f"    {MODEL_PATH.relative_to(ML_DIR.parent.parent)}")
    print(f"    {REPORT_PATH.relative_to(ML_DIR.parent.parent)}")
    print(f"    {CM_PATH.relative_to(ML_DIR.parent.parent)}")
    print(f"{'='*55}\n")
    return meta


if __name__ == "__main__":
    train()
