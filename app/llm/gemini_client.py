"""
app/llm/gemini_client.py
Gemini integration for PNU Smart Academic Advisor.
All non-FAQ services route here for ranking + justification.
"""

import os
import json
import re
from typing import Any

import google.generativeai as genai

# ── Config ────────────────────────────────────────────────────────────────────
GEMINI_MODEL = "gemini-1.5-flash"
genai.configure(api_key=os.environ.get("GEMINI_API_KEY", ""))

# ── Required JSON schema returned by Gemini ───────────────────────────────────
GEMINI_SCHEMA = {
    "top_choices": "list[str]   — ranked options (section CRNs or course codes)",
    "reasons":     "list[str]   — one Arabic reason per choice",
    "warnings":    "list[str]   — potential issues / conflicts to flag",
    "next_steps":  "list[str]   — actionable Arabic instructions for the student",
}


# ── Prompt builder ────────────────────────────────────────────────────────────
def build_prompt(payload: dict) -> str:
    """
    Build an Arabic prompt from a structured payload.

    Expected payload keys:
        service_type  : str   (CONFLICTS | FULL_SECTIONS | BACK_TO_BACK |
                               EXCESSIVE_BREAKS | TRANSFER_STUDENT | ADVISOR_ASSIGNMENT)
        student       : dict  (id, name, major, level, gpa, isTransfer)
        current_schedule: list[dict]  (ScheduleItem objects)
        computed_metrics: dict        (conflicts, break_minutes, seats, demand)
        catalog_sections: list[dict]  (open sections from Banner)
        extra_notes   : str   (optional)
    """
    service = payload.get("service_type", "GENERAL")
    student = payload.get("student", {})
    schedule = payload.get("current_schedule", [])
    metrics  = payload.get("computed_metrics", {})
    catalog  = payload.get("catalog_sections", [])
    notes    = payload.get("extra_notes", "")

    service_instructions = {
        "CONFLICTS": (
            "الطالبة تريد إضافة مادة جديدة لكنها تتعارض مع جدولها الحالي. "
            "قدّمي بديلاً من الشعب المفتوحة بدون تعارض، ورتّبيها من الأفضل للأسوأ."
        ),
        "FULL_SECTIONS": (
            "الشعبة التي تريدها الطالبة ممتلئة. "
            "ابحثي في الكتالوج عن شعب مفتوحة لنفس المادة وقييها بناءً على المقاعد والطلب."
        ),
        "BACK_TO_BACK": (
            "الطالبة تريد إضافة بريك بين محاضراتها. "
            "اقترحي شعباً بديلة لنفس المواد تُنشئ فجوات زمنية مناسبة."
        ),
        "EXCESSIVE_BREAKS": (
            "البريكات في جدول الطالبة طويلة جداً. "
            "اقترحي شعباً بديلة تُقلل الفراغ الكلي بين المحاضرات."
        ),
        "TRANSFER_STUDENT": (
            "طالبة محولة، قيّمي المواد المتبقية لها وقترحي ترتيب تسجيلها "
            "بحسب المستوى والمتطلبات السابقة."
        ),
        "ADVISOR_ASSIGNMENT": (
            "طالبة جديدة تحتاج لتعيين مرشدة. "
            "رحّبي بها، اقترحي جدول مستوى أول مناسب لتخصصها."
        ),
    }

    task_instruction = service_instructions.get(
        service,
        "حلّلي وضع الطالبة الأكاديمي وقدّمي أفضل التوصيات."
    )

    prompt = f"""
أنتِ مستشارة أكاديمية ذكية في جامعة الأميرة نورة (PNU).

## المهمة
{task_instruction}

## بيانات الطالبة
{json.dumps(student, ensure_ascii=False, indent=2)}

## الجدول الحالي
{json.dumps(schedule, ensure_ascii=False, indent=2)}

## المقاييس المحسوبة من الـ Backend
- التعارضات الزمنية  : {metrics.get("conflicts", 0)}
- إجمالي دقائق البريك: {metrics.get("break_minutes", 0)}
- المقاعد الشاغرة    : {metrics.get("seats_available", "N/A")}
- نسبة الطلب         : {metrics.get("demand_ratio", "N/A")}

## الشعب المفتوحة من الكتالوج
{json.dumps(catalog, ensure_ascii=False, indent=2)}

## ملاحظات إضافية
{notes or "لا يوجد"}

## تعليمات الإخراج
أرجعي JSON صحيحًا فقط بالبنية التالية — بدون أي نص خارج الـ JSON:

{{
  "top_choices": ["CRN أو كود المادة الأول", "الثاني", "..."],
  "reasons":     ["سبب الاختيار الأول بالعربي", "الثاني", "..."],
  "warnings":    ["تحذير 1 إن وجد", "..."],
  "next_steps":  ["خطوة 1 للطالبة", "خطوة 2", "..."]
}}

- top_choices يجب أن تكون مرتّبة من الأفضل للأسوأ.
- كل قائمة يجب أن تحتوي على عنصر واحد على الأقل.
- لا تضيفي شرحاً خارج الـ JSON.
"""
    return prompt.strip()


# ── JSON validator ─────────────────────────────────────────────────────────────
def validate_json(resp: str) -> dict:
    """
    Parse and validate Gemini's response.
    Returns a dict with the four required keys.
    Raises ValueError if the structure is invalid.
    """
    # Strip markdown fences if present
    clean = re.sub(r"```(?:json)?", "", resp).strip().strip("`")

    try:
        data = json.loads(clean)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Gemini returned non-JSON response: {exc}\nRaw: {resp[:500]}")

    required_keys = {"top_choices", "reasons", "warnings", "next_steps"}
    missing = required_keys - set(data.keys())
    if missing:
        raise ValueError(f"Gemini response missing keys: {missing}")

    for key in required_keys:
        if not isinstance(data[key], list):
            raise ValueError(f"Key '{key}' must be a list, got {type(data[key])}")

    # Ensure non-empty lists
    for key in required_keys:
        if len(data[key]) == 0:
            data[key] = ["—"]

    return data


# ── Main call ─────────────────────────────────────────────────────────────────
def call_gemini(payload: dict) -> dict:
    """
    Build prompt → call Gemini → validate → return structured dict.

    Returns:
        {
            "top_choices": [...],
            "reasons":     [...],
            "warnings":    [...],
            "next_steps":  [...],
        }

    On any error, returns a safe Arabic fallback.
    """
    try:
        prompt = build_prompt(payload)

        model = genai.GenerativeModel(
            model_name=GEMINI_MODEL,
            generation_config=genai.GenerationConfig(
                temperature=0.3,
                response_mime_type="application/json",
            ),
        )

        response = model.generate_content(prompt)
        raw_text = response.text or "{}"

        return validate_json(raw_text)

    except ValueError as ve:
        return _fallback(str(ve))
    except Exception as exc:
        return _fallback(str(exc))


def _fallback(reason: str = "") -> dict:
    return {
        "top_choices": ["راجعي الكتالوج يدوياً"],
        "reasons":     ["تعذّر الاتصال بـ Gemini — " + reason[:120]],
        "warnings":    ["النظام الاحتياطي قيد التشغيل"],
        "next_steps":  [
            "تحققي من اتصالك بالإنترنت.",
            "أعيدي المحاولة بعد دقيقة.",
            "تواصلي مع مرشدتك الأكاديمية إذا استمرت المشكلة.",
        ],
    }
