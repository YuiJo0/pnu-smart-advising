
# 🚀 دليل نشر مشروع مستشار نورة الذكي

هذا الدليل يشرح لكِ كيفية تحويل ملفات البرمجة الموجودة على جهازك إلى موقع حقيقي متاح للجميع على الإنترنت.

## 1. رفع المشروع على GitHub (المستودع)
هذه هي الخطوة الأولى والأساسية:
1. أنشئي حساباً على [GitHub](https://github.com/).
2. أنشئي مستودعاً جديداً (New Repository) وسمّيه `pnu-smart-advising`.
3. ارفعي ملفات المشروع (App.tsx, package.json, etc.) إلى هذا المستودع.

## 2. النشر عبر منصة Vercel (الأسهل والأسرع)
منصة [Vercel](https://vercel.com/) هي الأفضل لمشاريع React و Vite:
1. سجلّي دخولك في Vercel باستخدام حساب GitHub الخاص بكِ.
2. اضغطي على **"Add New"** ثم **"Project"**.
3. اختاري مستودع `pnu-smart-advising` الذي أنشأتِه.
4. **خطوة مهمة جداً (مفتاح الذكاء الاصطناعي):**
   - قبل الضغط على Deploy، ابحثي عن قسم **Environment Variables**.
   - أضيفي متغيراً جديداً:
     - الاسم (Key): `API_KEY`
     - القيمة (Value): ضعي مفتاح Gemini الخاص بكِ هنا.
5. اضغطي على **Deploy**. خلال دقيقة واحدة، سيكون لديكِ رابط مباشر لموقعك (مثلاً: `pnu-smart-advising.vercel.app`).

## 3. خيارات أخرى للنشر
- **Netlify:** تشبه Vercel تماماً وتوفر ميزة السحب والإفلات للمجلد مباشرة.
- **GitHub Pages:** مجانية تماماً ولكنها تحتاج لبعض الإعدادات الإضافية لمشاريع React.

## ⚠️ ملاحظة أمنية
لا تقومي أبداً بكتابة مفتاح الـ API مباشرة داخل الكود إذا كنتِ ستنشرين الموقع للعامة. استخدمي دائماً خاصية **Environment Variables** في منصة النشر كما شرحنا أعلاه، ليبقى مفتاحك سرياً ومحميّاً.

---
**بالتوفيق في مشروعك الأكاديمي! 🌸**

# Project Academic Summary

This project implements a hybrid smart academic advising system that integrates machine learning and non-machine learning components.

## AI Models

### 1. Intent Classification Model (`app/ml/train_intent_classifier.py`)
Classifies student requests into 7 academic service categories:
`CONFLICTS` · `FULL_SECTIONS` · `BACK_TO_BACK` · `EXCESSIVE_BREAKS` · `TRANSFER_STUDENT` · `ADVISOR_ASSIGN` · `GENERAL`

- **Algorithm:** TF-IDF (character n-grams 2–4) + Logistic Regression
- **Training data:** 111 labelled Arabic/English phrases
- **Accuracy:** 0.74 · **F1 macro:** 0.75 · **CV F1:** 0.76 ± 0.09
- **Output:** `models/intent_model.joblib` · `results/intent_report.json`

### 2. Section Fill Predictor (`app/ml/train_fill_predictor.py`)
Binary classifier — predicts whether a section will fill up within 6 hours.

- **Algorithm:** Random Forest (200 trees, max_depth=8) — best of RF vs Logistic Regression
- **Features:** `available_seats`, `enrolled_ratio`, `delta_enrolled_last_hour`, `hour_of_day`, `day_of_week`
- **Training data:** 5,000 synthetic rows (realistic Beta-distributed enrollment patterns)
- **Accuracy:** 0.86 · **F1:** 0.67 · **ROC-AUC:** 0.94 · **CV ROC-AUC:** 0.937 ± 0.008
- **Output:** `models/fill_model.joblib` · `results/performance_report.json` · `results/confusion_matrix.png`

#### Frontend Inference Note
The React frontend (`App.tsx`) performs **zero-latency client-side inference** using weights extracted from a Logistic Regression model (ROC-AUC ≈ 0.94). This avoids a backend round-trip for the fill-probability badge. The backend Random Forest model is available for server-side use via `fill_predictor.py`.

## Non-ML Components
- Banner data integration (course sections and availability via `app/scraper/`)
- Rule-based schedule validation (conflict detection, credit-hour limits)
- Break optimization engine (BreakOptimizer)
- Gemini AI assistant (`app/services/geminiService.ts`)
- Email notifications and ticketing
- Rule-based fallback when ML confidence is low

## Reproducing Results
```bash
python -m app.ml.train_fill_predictor      # → confusion_matrix.png + performance_report.json
python -m app.ml.train_intent_classifier   # → intent_report.json
```

## Summary Statement (Ready for Report)
The proposed smart academic advising system is a hybrid solution integrating machine learning and rule-based components. The system implements two AI models: (1) an **Intent Classification Model** (TF-IDF + Logistic Regression, F1=0.75) that identifies the student's academic issue from free-text input, and (2) a **Section Fill Predictor** (Random Forest, ROC-AUC=0.94) trained on 5,000 synthetic enrollment records. Frontend inference uses extracted Logistic Regression weights for zero-latency predictions. Non-ML components including rule-based conflict resolution, Banner scraping, and a Gemini-powered assistant provide a reliable fallback and baseline system.
