"""
app/ml/train_intent_classifier.py
====================================
Intent Classifier — يُصنّف طلب الطالبة إلى خدمة أكاديمية مناسبة.

الفئات:
    CONFLICTS        — تعارض في الجدول
    FULL_SECTIONS    — الشعبة ممتلئة
    BACK_TO_BACK     — محاضرات متلاصقة
    EXCESSIVE_BREAKS — فراغات طويلة
    TRANSFER_STUDENT — طالبة محولة
    ADVISOR_ASSIGN   — تعيين مرشدة
    GENERAL          — سؤال عام

المخرجات:
    models/intent_model.joblib
    results/intent_report.json

الاستخدام:
    python -m app.ml.train_intent_classifier
"""

import json
import numpy as np
import pandas as pd
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.metrics import (
    accuracy_score, f1_score,
    classification_report, confusion_matrix,
)
import joblib

# ── Paths ─────────────────────────────────────────────────────────────────────
ML_DIR      = Path(__file__).parent
MODEL_PATH  = ML_DIR / "models"  / "intent_model.joblib"
RESULTS_DIR = ML_DIR / "results"
REPORT_PATH = RESULTS_DIR / "intent_report.json"

LABELS = [
    "CONFLICTS", "FULL_SECTIONS", "BACK_TO_BACK",
    "EXCESSIVE_BREAKS", "TRANSFER_STUDENT", "ADVISOR_ASSIGN", "GENERAL",
]

# ══════════════════════════════════════════════════════════════════════════════
# Training Data — Arabic + English phrases per intent
# ══════════════════════════════════════════════════════════════════════════════

TRAINING_DATA = [
    # ── CONFLICTS ──────────────────────────────────────────────────────────────
    ("عندي تعارض في الجدول",                              "CONFLICTS"),
    ("المادة تتعارض مع مادة ثانية",                       "CONFLICTS"),
    ("شعبتين بنفس الوقت",                                 "CONFLICTS"),
    ("في تداخل في مواعيد محاضراتي",                       "CONFLICTS"),
    ("كيف أحل تعارض الجدول",                              "CONFLICTS"),
    ("لقيت تعارض",                                        "CONFLICTS"),
    ("المادة تتقاطع مع محاضرة ثانية",                     "CONFLICTS"),
    ("مادتين تتعارضان",                                    "CONFLICTS"),
    ("الجدول فيه تعارض",                                   "CONFLICTS"),
    ("محاضرتين بنفس اليوم والوقت",                         "CONFLICTS"),
    ("conflict in my schedule",                            "CONFLICTS"),
    ("time conflict between two courses",                  "CONFLICTS"),
    ("overlapping classes",                                "CONFLICTS"),
    ("schedule conflict",                                  "CONFLICTS"),
    ("two courses at the same time",                       "CONFLICTS"),
    ("my courses overlap",                                 "CONFLICTS"),
    ("I have a timing conflict",                           "CONFLICTS"),
    ("how to resolve schedule conflict",                   "CONFLICTS"),

    # ── FULL_SECTIONS ──────────────────────────────────────────────────────────
    ("الشعبة ممتلئة",                                      "FULL_SECTIONS"),
    ("ما فيه مقاعد",                                       "FULL_SECTIONS"),
    ("المادة مغلقة",                                       "FULL_SECTIONS"),
    ("كل الشعب ممتلئة",                                   "FULL_SECTIONS"),
    ("ما لقيت شعبة مفتوحة",                                "FULL_SECTIONS"),
    ("مقاعد المادة كلها اتحجزت",                           "FULL_SECTIONS"),
    ("الشعبة اكتملت",                                      "FULL_SECTIONS"),
    ("لا يوجد مقاعد متاحة",                                "FULL_SECTIONS"),
    ("الشعب كلها مليانة",                                  "FULL_SECTIONS"),
    ("أبغى أضاف للقائمة الانتظارية",                       "FULL_SECTIONS"),
    ("section is full",                                    "FULL_SECTIONS"),
    ("no seats available",                                 "FULL_SECTIONS"),
    ("course is closed",                                   "FULL_SECTIONS"),
    ("waitlist",                                           "FULL_SECTIONS"),
    ("section closed",                                     "FULL_SECTIONS"),
    ("all sections are full",                              "FULL_SECTIONS"),
    ("no open sections",                                   "FULL_SECTIONS"),
    ("how to join waitlist",                               "FULL_SECTIONS"),

    # ── BACK_TO_BACK ───────────────────────────────────────────────────────────
    ("محاضراتي متلاصقة",                                  "BACK_TO_BACK"),
    ("ما عندي راحة بين المحاضرات",                        "BACK_TO_BACK"),
    ("أبغى فترة بين المواد",                               "BACK_TO_BACK"),
    ("المحاضرات بدون فواصل",                              "BACK_TO_BACK"),
    ("أبغى استراحة بين الدروس",                           "BACK_TO_BACK"),
    ("المحاضرات تالية لبعض",                               "BACK_TO_BACK"),
    ("ما في وقت بين الحصص",                               "BACK_TO_BACK"),
    ("الجدول ما فيه فراغ بين المحاضرات",                  "BACK_TO_BACK"),
    ("back to back classes",                               "BACK_TO_BACK"),
    ("no break between lectures",                          "BACK_TO_BACK"),
    ("need a gap between classes",                         "BACK_TO_BACK"),
    ("consecutive classes no break",                       "BACK_TO_BACK"),
    ("classes right after each other",                     "BACK_TO_BACK"),
    ("no rest between courses",                            "BACK_TO_BACK"),
    ("I need time between classes",                        "BACK_TO_BACK"),

    # ── EXCESSIVE_BREAKS ───────────────────────────────────────────────────────
    ("عندي فراغات كثيرة في الجدول",                       "EXCESSIVE_BREAKS"),
    ("جدولي فيه فراغات طويلة",                            "EXCESSIVE_BREAKS"),
    ("انتظر ساعات بين المحاضرات",                         "EXCESSIVE_BREAKS"),
    ("أبغى أضغط الجدول",                                  "EXCESSIVE_BREAKS"),
    ("الجدول فيه وقت ضايع",                               "EXCESSIVE_BREAKS"),
    ("عندي فراغ ثلاث ساعات",                              "EXCESSIVE_BREAKS"),
    ("جدولي مفكك",                                         "EXCESSIVE_BREAKS"),
    ("الجدول غير متوازن",                                  "EXCESSIVE_BREAKS"),
    ("too many gaps in schedule",                          "EXCESSIVE_BREAKS"),
    ("long breaks between classes",                        "EXCESSIVE_BREAKS"),
    ("wasted time between lectures",                       "EXCESSIVE_BREAKS"),
    ("compress my schedule",                               "EXCESSIVE_BREAKS"),
    ("big gap in my timetable",                            "EXCESSIVE_BREAKS"),
    ("3 hour break between classes",                       "EXCESSIVE_BREAKS"),
    ("my schedule has too many free periods",              "EXCESSIVE_BREAKS"),

    # ── TRANSFER_STUDENT ───────────────────────────────────────────────────────
    ("أنا طالبة محولة",                                    "TRANSFER_STUDENT"),
    ("حولت من جامعة ثانية",                                "TRANSFER_STUDENT"),
    ("عندي مواد معادلة",                                   "TRANSFER_STUDENT"),
    ("ما أعرف أي مواد أسجل بعد التحويل",                  "TRANSFER_STUDENT"),
    ("جديدة في الجامعة جيت من جامعة غيرها",               "TRANSFER_STUDENT"),
    ("تحويل من جامعة أخرى",                                "TRANSFER_STUDENT"),
    ("أبغى أعادل مواد التحويل",                            "TRANSFER_STUDENT"),
    ("ما أعرف خطتي الدراسية بعد التحويل",                 "TRANSFER_STUDENT"),
    ("transfer student",                                   "TRANSFER_STUDENT"),
    ("transferred from another university",                "TRANSFER_STUDENT"),
    ("credit transfer",                                    "TRANSFER_STUDENT"),
    ("equivalent courses",                                 "TRANSFER_STUDENT"),
    ("transferred credits",                                "TRANSFER_STUDENT"),
    ("I just transferred here",                            "TRANSFER_STUDENT"),
    ("course equivalency after transfer",                  "TRANSFER_STUDENT"),
    ("new transfer student need help",                     "TRANSFER_STUDENT"),

    # ── ADVISOR_ASSIGN ─────────────────────────────────────────────────────────
    ("أبغى أعرف مرشدتي",                                  "ADVISOR_ASSIGN"),
    ("من هي مرشدتي الأكاديمية",                           "ADVISOR_ASSIGN"),
    ("أحتاج مرشدة أكاديمية",                              "ADVISOR_ASSIGN"),
    ("كيف أتواصل مع المرشدة",                             "ADVISOR_ASSIGN"),
    ("ما عندي مرشدة",                                      "ADVISOR_ASSIGN"),
    ("أبغى أحجز موعد مع المرشدة",                         "ADVISOR_ASSIGN"),
    ("اسم مرشدتي الأكاديمية",                              "ADVISOR_ASSIGN"),
    ("assign me an advisor",                               "ADVISOR_ASSIGN"),
    ("who is my advisor",                                  "ADVISOR_ASSIGN"),
    ("academic advisor assignment",                        "ADVISOR_ASSIGN"),
    ("need an advisor",                                    "ADVISOR_ASSIGN"),
    ("how to contact my academic advisor",                 "ADVISOR_ASSIGN"),
    ("book appointment with advisor",                      "ADVISOR_ASSIGN"),
    ("I don't have an assigned advisor",                   "ADVISOR_ASSIGN"),

    # ── GENERAL ────────────────────────────────────────────────────────────────
    ("كيف أسجل مادة",                                     "GENERAL"),
    ("متى يبدأ التسجيل",                                  "GENERAL"),
    ("ما هي ساعات المادة",                                "GENERAL"),
    ("أين مكتب الدكتورة",                                 "GENERAL"),
    ("أبغى أعرف عن التخصص",                               "GENERAL"),
    ("كيف أرفع عذر",                                      "GENERAL"),
    ("ما هي متطلبات التخرج",                              "GENERAL"),
    ("كيف أضيف أو أحذف مادة",                            "GENERAL"),
    ("how do I register for a course",                     "GENERAL"),
    ("when does registration open",                        "GENERAL"),
    ("credit hours for a course",                          "GENERAL"),
    ("where is the professor office",                      "GENERAL"),
    ("graduation requirements",                            "GENERAL"),
    ("how to add or drop a course",                        "GENERAL"),
    ("what is the deadline for withdrawal",                "GENERAL"),
]

# ══════════════════════════════════════════════════════════════════════════════

def build_dataset():
    texts  = [t for t, _ in TRAINING_DATA]
    labels = [l for _, l in TRAINING_DATA]
    return texts, labels


def train():
    print("\n" + "="*55)
    print("  PNU Intent Classifier — Training")
    print("="*55 + "\n")

    texts, labels = build_dataset()
    print(f"[data] {len(texts)} labelled phrases | {len(LABELS)} classes")

    X_train, X_test, y_train, y_test = train_test_split(
        texts, labels, test_size=0.20, random_state=42, stratify=labels
    )
    print(f"[split] Train: {len(X_train)} | Test: {len(X_test)}")

    # TF-IDF + Logistic Regression pipeline
    model = Pipeline([
        ("tfidf", TfidfVectorizer(
            analyzer="char_wb",    # character n-grams handle Arabic well
            ngram_range=(2, 4),
            min_df=1,
            max_features=5000,
            sublinear_tf=True,
        )),
        ("clf", LogisticRegression(
            max_iter=1000,
            class_weight="balanced",
            random_state=42,
            C=2.0,
            solver="lbfgs",
        )),
    ])

    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)

    acc = accuracy_score(y_test, y_pred)
    f1  = f1_score(y_test, y_pred, average="macro", zero_division=0)
    cm  = confusion_matrix(y_test, y_pred, labels=LABELS).tolist()

    print(f"\n  Accuracy  : {acc:.4f}")
    print(f"  F1 (macro): {f1:.4f}")
    print(classification_report(y_test, y_pred, labels=LABELS, zero_division=0))

    # Cross-val (leave-one-out style given small dataset)
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(model, texts, labels, cv=cv,
                                scoring="f1_macro", n_jobs=-1)
    print(f"  5-fold CV F1 macro: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

    # Save model
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    meta = {
        "model_name": "IntentClassifier (TF-IDF + LR)",
        "labels": LABELS,
        "n_samples": len(texts),
        "accuracy":  round(acc, 4),
        "f1_macro":  round(f1,  4),
        "cv_f1":     round(float(cv_scores.mean()), 4),
        "cv_std":    round(float(cv_scores.std()),  4),
    }
    joblib.dump({"model": model, "meta": meta, "labels": LABELS},
                MODEL_PATH, compress=3)
    print(f"\n💾 Model → {MODEL_PATH}")

    # Save report
    report_data = {
        **meta,
        "confusion_matrix": cm,
        "classification_report": classification_report(
            y_test, y_pred, labels=LABELS, zero_division=0, output_dict=True),
    }
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report_data, f, ensure_ascii=False, indent=2)
    print(f"[save] intent_report.json → {REPORT_PATH}")

    # Quick inference test
    print("\n[test] Quick inference:")
    test_phrases = [
        "عندي تعارض في الجدول",
        "الشعبة ممتلئة",
        "أنا طالبة محولة",
        "schedule conflict",
    ]
    for p in test_phrases:
        pred = model.predict([p])[0]
        prob = max(model.predict_proba([p])[0])
        print(f"  '{p[:35]}' → {pred} ({prob:.2%})")

    print(f"\n{'='*55}")
    print(f"  Accuracy={acc:.4f}  F1={f1:.4f}  CV={cv_scores.mean():.4f}")
    print(f"{'='*55}\n")
    return meta


if __name__ == "__main__":
    train()
