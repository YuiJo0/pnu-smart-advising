import { GoogleGenAI } from "@google/genai";
import { ServiceType, Student, ScheduleItem, AIReasoning } from "../types";
import { MOCK_SECTIONS, MOCK_COURSES } from "../constants";

// ── Gemini client ─────────────────────────────────────────────────────────────
const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_API_KEY ?? "" });
const MODEL_NAME = "gemini-1.5-flash";

// ── Compute backend metrics locally before sending to Gemini ─────────────────
function parseMin(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function computeMetrics(
  schedule: ScheduleItem[],
  targetCrn?: string
): {
  conflicts:       number;
  break_minutes:   number;
  seats_available: number;
  demand_ratio:    string;
} {
  // 1. Count time conflicts
  const byDay: Record<string, { start: number; end: number; crn: string }[]> = {};
  schedule.forEach(item => {
    item.meetings.forEach(meet => {
      meet.days.forEach(day => {
        if (!byDay[day]) byDay[day] = [];
        byDay[day].push({
          start: parseMin(meet.startTime),
          end:   parseMin(meet.endTime),
          crn:   item.crn,
        });
      });
    });
  });

  let conflicts = 0;
  Object.values(byDay).forEach(slots => {
    slots.sort((a, b) => a.start - b.start);
    for (let i = 0; i < slots.length - 1; i++) {
      if (slots[i].end > slots[i + 1].start) conflicts++;
    }
  });

  // 2. Total break minutes
  let breakMinutes = 0;
  Object.values(byDay).forEach(slots => {
    slots.sort((a, b) => a.start - b.start);
    for (let i = 1; i < slots.length; i++) {
      const gap = slots[i].start - slots[i - 1].end;
      if (gap > 0) breakMinutes += gap;
    }
  });

  // 3. Seats & demand for target section
  let seatsAvailable = 0;
  let demandRatio    = "N/A";
  if (targetCrn) {
    const sec = MOCK_SECTIONS.find(s => s.crn === targetCrn);
    if (sec) {
      seatsAvailable = sec.availableSeats;
      const enrolled = sec.totalSeats - sec.availableSeats;
      demandRatio    = `${((enrolled / sec.totalSeats) * 100).toFixed(1)}%`;
    }
  } else {
    // aggregate
    const openSections = MOCK_SECTIONS.filter(s => s.availableSeats > 0);
    seatsAvailable = openSections.reduce((acc, s) => acc + s.availableSeats, 0);
  }

  return {
    conflicts,
    break_minutes:   breakMinutes,
    seats_available: seatsAvailable,
    demand_ratio:    demandRatio,
  };
}

// ── Prompt builder ─────────────────────────────────────────────────────────────
function buildPrompt(
  type: ServiceType,
  student: Student,
  schedule: ScheduleItem[],
  metrics: ReturnType<typeof computeMetrics>,
  catalogSections: typeof MOCK_SECTIONS,
  extraNotes?: string
): string {
  const serviceInstructions: Partial<Record<ServiceType, string>> = {
    [ServiceType.CONFLICTS]: "الطالبة تريد إضافة مادة جديدة لكنها تتعارض مع جدولها الحالي. قدّمي بديلاً من الشعب المفتوحة بدون تعارض، ورتّبيها من الأفضل للأسوأ.",
    [ServiceType.FULL_SECTIONS]: "الشعبة التي تريدها الطالبة ممتلئة. ابحثي في الكتالوج عن شعب مفتوحة لنفس المادة وقييها بناءً على المقاعد والطلب.",
    [ServiceType.BACK_TO_BACK]: "الطالبة تريد إضافة بريك بين محاضراتها. اقترحي شعباً بديلة لنفس المواد تُنشئ فجوات زمنية مناسبة.",
    [ServiceType.EXCESSIVE_BREAKS]: "البريكات في جدول الطالبة طويلة جداً. اقترحي شعباً بديلة تُقلل الفراغ الكلي بين المحاضرات.",
    [ServiceType.TRANSFER_STUDENT]: "طالبة محولة، قيّمي المواد المتبقية لها وقترحي ترتيب تسجيلها بحسب المستوى والمتطلبات السابقة.",
    [ServiceType.ADVISOR_ASSIGNMENT]: `طالبة جديدة تخصص ${student.major}. رحّبي بها واقترحي جدول مستوى أول مناسب لتخصصها.`,
  };

  const task = serviceInstructions[type] ?? "حلّلي وضع الطالبة الأكاديمي وقدّمي أفضل التوصيات.";

  return `
أنتِ مستشارة أكاديمية ذكية في جامعة الأميرة نورة (PNU).

## المهمة
${task}

## بيانات الطالبة
${JSON.stringify(student, null, 2)}

## الجدول الحالي
${JSON.stringify(schedule, null, 2)}

## المقاييس المحسوبة من الـ Backend
- التعارضات الزمنية   : ${metrics.conflicts}
- إجمالي دقائق البريك : ${metrics.break_minutes}
- المقاعد الشاغرة     : ${metrics.seats_available}
- نسبة الطلب          : ${metrics.demand_ratio}

## الشعب المفتوحة من الكتالوج
${JSON.stringify(catalogSections.slice(0, 20), null, 2)}

## ملاحظات إضافية
${extraNotes ?? "لا يوجد"}

## تعليمات الإخراج
أرجعي JSON صحيحًا فقط بالبنية التالية — بدون أي نص خارج الـ JSON:

{
  "top_choices": ["CRN أو كود المادة الأول", "..."],
  "reasons":     ["سبب الاختيار الأول بالعربي", "..."],
  "warnings":    ["تحذير 1 إن وجد", "..."],
  "next_steps":  ["خطوة 1 للطالبة", "..."]
}

- top_choices يجب أن تكون مرتّبة من الأفضل للأسوأ.
- كل قائمة يجب أن تحتوي على عنصر واحد على الأقل.
- لا تضيفي شرحاً خارج الـ JSON.
`.trim();
}

// ── Validate & normalise Gemini response ──────────────────────────────────────
function parseGeminiResponse(raw: string): AIReasoning {
  const clean = raw.replace(/```(?:json)?/g, "").trim();
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(clean);
  } catch {
    throw new Error("Gemini returned non-JSON: " + clean.slice(0, 300));
  }

  const asArr = (v: unknown): string[] =>
    Array.isArray(v) ? (v as string[]) : [String(v ?? "—")];

  const top_choices = asArr(data.top_choices);
  const reasons     = asArr(data.reasons);
  const warnings    = asArr(data.warnings);
  const next_steps  = asArr(data.next_steps);

  return {
    top_choices,
    reasons,
    warnings,
    next_steps,
    // Legacy shims
    action:     top_choices[0] ?? "—",
    reason:     reasons[0]     ?? "—",
    dataSource: "Gemini — Banner Academic Portal",
  };
}

// ── Fallback ──────────────────────────────────────────────────────────────────
function fallback(err: string): AIReasoning {
  return {
    top_choices: ["راجعي الكتالوج يدوياً"],
    reasons:     ["تعذّر الاتصال بـ Gemini: " + err.slice(0, 100)],
    warnings:    ["النظام الاحتياطي قيد التشغيل"],
    next_steps:  ["تحققي من اتصالك بالإنترنت.", "أعيدي المحاولة بعد دقيقة."],
    action:      "تم تفعيل محرك نورة الاحتياطي.",
    reason:      "نواجه ضغطاً في الاتصال.",
    dataSource:  "PNU Local Engine",
  };
}

// ── Main export ───────────────────────────────────────────────────────────────
export const analyzeScheduleIssue = async (
  type: ServiceType,
  student: Student,
  currentSchedule: ScheduleItem[],
  details?: string,
  targetCrn?: string        // optional: pass the target CRN for demand metrics
): Promise<AIReasoning> => {

  // Step 1: Backend computes metrics
  const metrics = computeMetrics(currentSchedule, targetCrn);

  // Step 2: Filter open catalog sections
  const openSections = MOCK_SECTIONS.filter(s => s.availableSeats > 0);

  // Step 3: Build prompt
  const prompt = buildPrompt(type, student, currentSchedule, metrics, openSections, details);

  try {
    const result  = await ai.models.generateContent({
      model:    MODEL_NAME,
      contents: prompt,
    });
    const rawText = result.text ?? "{}";
    return parseGeminiResponse(rawText);
  } catch (error: unknown) {
    console.error("Gemini Analysis Error:", error);
    return fallback(String(error));
  }
};
