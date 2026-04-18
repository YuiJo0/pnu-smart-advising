"""
app/scraper/test_scrape_sections.py
====================================
سكربت اختبار: يستخرج أول 5 شعب (ZKA + AAL) من constants.ts
بدون الحاجة لتسجيل دخول أو اتصال بالإنترنت.

الاستخدام:
    python app/scraper/test_scrape_sections.py
    أو:
    python -m app.scraper.test_scrape_sections

النتيجة:
    app/scraper/test_sections.json
"""

import re
import json
from pathlib import Path
from datetime import datetime

# ── Config ─────────────────────────────────────────────────────────────────────
CONSTANTS_PATH = Path(__file__).parent.parent.parent / "constants.ts"
OUTPUT_PATH    = Path(__file__).parent / "test_sections.json"
SUBJECTS       = {"ZKA", "AAL"}   # المواد المطلوبة
TEST_LIMIT     = 5                 # أول 5 شعب فقط


def log(msg: str):
    ts = datetime.now().strftime("%H:%M:%S")
    print(f"[{ts}] {msg}")


# ══════════════════════════════════════════════════════════════════════════════
# 1) قراءة MOCK_COURSES
# ══════════════════════════════════════════════════════════════════════════════

def parse_courses(ts_text: str) -> dict:
    courses = {}
    start = ts_text.find("export const MOCK_COURSES")
    end   = ts_text.find("export const MOCK_SECTIONS")
    if start == -1 or end == -1:
        log("⚠️  لم أجد MOCK_COURSES أو MOCK_SECTIONS في الملف")
        return courses

    block = ts_text[start:end]
    pattern = re.compile(
        r"\{\s*id:\s*'([^']+)'.*?"
        r"code:\s*'([^']+)'.*?"
        r"name:\s*'([^']+)'.*?"
        r"subject:\s*'([^']+)'",
        re.DOTALL,
    )
    for m in pattern.finditer(block):
        cid, code, name, subject = m.group(1), m.group(2), m.group(3), m.group(4)
        courses[cid] = {"code": code, "name": name, "subject": subject.upper()}

    log(f"✅ تم تحليل {len(courses)} مادة من MOCK_COURSES")
    return courses


# ══════════════════════════════════════════════════════════════════════════════
# 2) قراءة MOCK_SECTIONS
# ══════════════════════════════════════════════════════════════════════════════

def parse_sections(ts_text: str) -> list:
    raw_sections = []
    start = ts_text.find("export const MOCK_SECTIONS")
    if start == -1:
        log("❌ لم أجد MOCK_SECTIONS في الملف")
        return raw_sections

    block = ts_text[start:]
    pattern = re.compile(
        r"\{\s*id:\s*'([^']+)',\s*"
        r"crn:\s*'([^']+)',\s*"
        r"courseId:\s*'([^']+)',\s*"
        r"sectionNumber:\s*'([^']+)',\s*"
        r"availableSeats:\s*(\d+),\s*"
        r"totalSeats:\s*(\d+),\s*"
        r"instructor:\s*'([^']*)',\s*"
        r"creditHours:\s*(\d+),\s*"
        r"meetings:\s*(\[.*?\])\s*\}",
        re.DOTALL,
    )
    for m in pattern.finditer(block):
        raw_sections.append({
            "id":             m.group(1),
            "crn":            m.group(2),
            "courseId":       m.group(3),
            "sectionNumber":  m.group(4),
            "availableSeats": int(m.group(5)),
            "totalSeats":     int(m.group(6)),
            "instructor":     m.group(7),
            "creditHours":    int(m.group(8)),
            "meetings_raw":   m.group(9),
        })

    log(f"✅ تم تحليل {len(raw_sections)} شعبة من MOCK_SECTIONS")
    return raw_sections


# ══════════════════════════════════════════════════════════════════════════════
# 3) تحليل الـ meetings
# ══════════════════════════════════════════════════════════════════════════════

def parse_meetings(meetings_raw: str) -> list:
    meetings = []
    pattern = re.compile(
        r"\{\s*days:\s*\[([^\]]*)\],\s*"
        r"startTime:\s*'([^']+)',\s*"
        r"endTime:\s*'([^']+)'\s*\}",
    )
    for m in pattern.finditer(meetings_raw):
        days = re.findall(r"'([^']+)'", m.group(1))
        meetings.append({
            "days":      days,
            "startTime": m.group(2),
            "endTime":   m.group(3),
        })
    return meetings


# ══════════════════════════════════════════════════════════════════════════════
# 4) بناء السجل النهائي
# ══════════════════════════════════════════════════════════════════════════════

def build_record(raw: dict, courses: dict):
    course = courses.get(raw["courseId"])
    if not course:
        return None

    meetings   = parse_meetings(raw["meetings_raw"])
    all_days   = []
    start_time = ""
    end_time   = ""
    for mt in meetings:
        for d in mt["days"]:
            if d not in all_days:
                all_days.append(d)
        if not start_time:
            start_time = mt["startTime"]
            end_time   = mt["endTime"]

    return {
        "subject_code":    course["subject"],
        "course_code":     course["code"],
        "course_title":    course["name"],
        "section_number":  raw["sectionNumber"],
        "crn":             raw["crn"],
        "instructor_name": raw["instructor"],
        "days":            all_days,
        "start_time":      start_time,
        "end_time":        end_time,
        "building":        "",
        "room":            "",
        "seats_capacity":  raw["totalSeats"],
        "seats_taken":     raw["totalSeats"] - raw["availableSeats"],
        "seats_available": raw["availableSeats"],
        "status":          "OPEN" if raw["availableSeats"] > 0 else "FULL",
        "credit_hours":    raw["creditHours"],
        "meetings":        meetings,
    }


# ══════════════════════════════════════════════════════════════════════════════
# ▶  Main
# ══════════════════════════════════════════════════════════════════════════════

def main():
    print("\n" + "=" * 60)
    print("  PNU Section Extractor — Test Mode (5 sections)")
    print("  Source: constants.ts  |  No login required")
    print("=" * 60 + "\n")

    if not CONSTANTS_PATH.exists():
        log(f"❌ الملف غير موجود: {CONSTANTS_PATH}")
        return

    log(f"📂 قراءة: {CONSTANTS_PATH.name}")
    ts_text = CONSTANTS_PATH.read_text(encoding="utf-8")
    log("✅ تم قراءة constants.ts")

    courses  = parse_courses(ts_text)
    sections = parse_sections(ts_text)

    if not courses or not sections:
        log("❌ فشل تحليل البيانات")
        return

    log(f"\n🔍 تصفية مواد: {sorted(SUBJECTS)}")
    results = []

    for raw in sections:
        if len(results) >= TEST_LIMIT:
            break
        course = courses.get(raw["courseId"])
        if not course or course["subject"] not in SUBJECTS:
            continue
        record = build_record(raw, courses)
        if record:
            results.append(record)
            log(
                f"   ✓ Extracted section {len(results)}: "
                f"{record['course_code']} | "
                f"شعبة {record['section_number']} | "
                f"CRN: {record['crn']} | "
                f"{record['status']}"
            )

    if not results:
        log("\n⚠️  لم يتم استخراج أي شعبة — تأكدي من أسماء المواد في SUBJECTS")
        return

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)

    log(f"\n💾 تم الحفظ في: {OUTPUT_PATH}")

    print("\n" + "=" * 60)
    print("  النتائج")
    print("=" * 60)
    for i, s in enumerate(results, 1):
        days = "+".join(s["days"])
        print(
            f"  {i}. {s['course_code']:10} شعبة {s['section_number']:5} "
            f"CRN:{s['crn']:6}  {days:15} "
            f"{s['start_time']}-{s['end_time']}  "
            f"شاغر:{s['seats_available']:3}  {s['status']}"
        )
    print("=" * 60 + "\n")


if __name__ == "__main__":
    main()
