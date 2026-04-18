
import React, { useState, useEffect, useMemo } from 'react';
import {
  ServiceType,
  ScheduleItem,
  AIReasoning,
  Section,
  Course,
  Meeting
} from './types';
import {
  SERVICES,
  CURRENT_STUDENT,
  MOCK_SECTIONS,
  MOCK_COURSES,
  SUBJECT_OPTIONS,
  FACULTY_MEMBERS,
  GENERAL_FAQ,
  formatSectionLabel
} from './constants';
import { analyzeScheduleIssue } from './services/geminiService';
import ScheduleGrid from './components/ScheduleGrid';
import ServiceCard from './components/ServiceCard';

const App: React.FC = () => {
  const STORAGE_KEY_SCHEDULE = 'pnu_smart_schedule_v22';

  const [schedule, setSchedule] = useState<ScheduleItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SCHEDULE);
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [serviceStatuses, setServiceStatuses] =
    useState<Partial<Record<ServiceType, 'success' | 'pending' | 'error'>>>({});
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [isTransferFormOpen, setIsTransferFormOpen] = useState(false);
  const [isConflictSolverOpen, setIsConflictSolverOpen] = useState(false);
  const [isFullSectionSolverOpen, setIsFullSectionSolverOpen] = useState(false);
  const [isBreakOptimizerOpen, setIsBreakOptimizerOpen] = useState(false);
  const [isReduceBreakModalOpen, setIsReduceBreakModalOpen] = useState(false);
  const [isNewStudentModalOpen, setIsNewStudentModalOpen] = useState(false);

  const [transferData, setTransferData] = useState({ major: '', completedCourseIds: [] as string[] });
  // مستقل تماماً عن activeSubjectTab في قسم تصفح المواد
  const [transferSubjectTab, setTransferSubjectTab] = useState<typeof SUBJECT_OPTIONS[number]['label']>(SUBJECT_OPTIONS[0].label);
  const [newStudentData, setNewStudentData] = useState({ universityId: '', major: '' });
  const [targetCourseId, setTargetCourseId] = useState<string>('');
  const [closedCourseId, setClosedCourseId] = useState<string>('');

  const [browsingCourseId, setBrowsingCourseId] = useState<string | null>(null);
  // Conflict resolution modal state
  const [conflictModal, setConflictModal] = useState<{
    section: Section;
    course: Course;
    alternatives: { section: Section; gapScore: number }[];
  } | null>(null);
  const [activeSubjectTab, setActiveSubjectTab] =
    useState<typeof SUBJECT_OPTIONS[number]['label']>(
      SUBJECT_OPTIONS[0].label);
  const [loadingService, setLoadingService] = useState<ServiceType | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<AIReasoning | null>(null);
  const [breakSuggestions, setBreakSuggestions] = useState<{
    schedule: ScheduleItem[];
    score: number;
  }[]>([]);

  const [transferReport, setTransferReport] = useState<null | {
    advisor: string
    remainingCourses: Course[]
    requestId: string
    status: "قيد المعالجة" | "تم إخطار المرشدة" | "تمت الموافقة"
  }>(null)

  const hasTimeConflict = (items: ScheduleItem[]) => {
    const byDay: Record<string, { start: number; end: number }[]> = {};

    items.forEach(item => {
      item.meetings.forEach(meet => {
        meet.days.forEach(day => {
          if (!byDay[day]) byDay[day] = [];

          const [sh, sm] = meet.startTime.split(':').map(Number);
          const [eh, em] = meet.endTime.split(':').map(Number);

          byDay[day].push({
            start: sh * 60 + sm,
            end: eh * 60 + em
          });
        });
      });
    });

    for (const day in byDay) {
      const meetings = byDay[day].sort((a, b) => a.start - b.start);

      for (let i = 0; i < meetings.length - 1; i++) {
        if (meetings[i].end > meetings[i + 1].start) {
          return true;
        }
      }
    }

    return false;
  };

  const computeTotalGapMinutes = (items: ScheduleItem[]) => {
    const byDay: Record<string, { start: number; end: number }[]> = {};

    items.forEach(item => {
      item.meetings.forEach(meet => {
        meet.days.forEach(day => {
          if (!byDay[day]) byDay[day] = [];

          const [sh, sm] = meet.startTime.split(':').map(Number);
          const [eh, em] = meet.endTime.split(':').map(Number);

          byDay[day].push({
            start: sh * 60 + sm,
            end: eh * 60 + em
          });
        });
      });
    });

    let total = 0;

    Object.values(byDay).forEach(dayMeetings => {
      dayMeetings.sort((a, b) => a.start - b.start);

      for (let i = 0; i < dayMeetings.length - 1; i++) {
        const gap = dayMeetings[i + 1].start - dayMeetings[i].end;
        if (gap > 0) total += gap;
      }
    });

    return total;
  };

  const [isSuggestionModalOpen, setIsSuggestionModalOpen] = useState(false);
  const [facultyQuery, setFacultyQuery] = useState('');
  const [generalQuery, setGeneralQuery] = useState('');
  const [selectedFaqId, setSelectedFaqId] = useState<string | null>(null);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [bookModalMode, setBookModalMode] = useState<'post' | 'browse' | null>(null);
  const [optOutEmails, setOptOutEmails] = useState<boolean>(() => {
    return localStorage.getItem('pnu_opt_out_emails_v1') === '1';
  });

  useEffect(() => {
    localStorage.setItem('pnu_opt_out_emails_v1', optOutEmails ? '1' : '0');
  }, [optOutEmails]);

  const openOptOutForm = () => {
    const url = 'https://forms.office.com/pages/responsepage.aspx?id=7a1C5YGsR0yJ3RlSO6gu5dNbCMCdlGVHkrPqgu6ZquBUQUc4MDdHQU1VOTQ4NklTNzVRRE5UQzVWQS4u&origin=lprLink&route=shorturl';
    window.open(url, '_blank', 'noopener');
  };

  // Book Exchange feature
  interface BookItem {
    id: string;
    title: string;
    contact: string;
    imageDataUrl?: string;
    addedAt: number;
  }

  const BOOKS_KEY = 'pnu_book_exchange_v1';
  const [books, setBooks] = useState<BookItem[]>(() => {
    try {
      const saved = localStorage.getItem(BOOKS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [bookTitle, setBookTitle] = useState('');
  const [bookContact, setBookContact] = useState('');
  const [bookImageData, setBookImageData] = useState<string | undefined>(undefined);

  useEffect(() => {
    localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
  }, [books]);

  const handleImageChange = (file?: File) => {
    if (!file) return setBookImageData(undefined);
    const reader = new FileReader();
    reader.onload = () => setBookImageData(reader.result as string);
    reader.readAsDataURL(file);
  };

  const addBook = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!bookTitle.trim() || !bookContact.trim()) return;
    const item: BookItem = {
      id: `b_${Date.now()}`,
      title: bookTitle.trim(),
      contact: bookContact.trim(),
      imageDataUrl: bookImageData,
      addedAt: Date.now()
    };
    setBooks(prev => [item, ...prev]);
    setBookTitle('');
    setBookContact('');
    setBookImageData(undefined);
  };

  const removeBook = (id: string) => {
    setBooks(prev => prev.filter(b => b.id !== id));
  };

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SCHEDULE, JSON.stringify(schedule));

    // ── Auto-register free slots for all courses in current schedule ─────
    // Every time the schedule changes, re-compute free slots and publish them
    // so that when multiple students use the site, their free times aggregate.
    if (schedule.length > 0) {
      const freeSlots = (() => {
        const DAYS_EN = ['SUN','MON','TUE','WED','THU'];
        const DAY_AR: Record<string,string> = {
          SUN:'الأحد',MON:'الاثنين',TUE:'الثلاثاء',WED:'الأربعاء',THU:'الخميس'
        };
        const WORK_START = 8*60, WORK_END = 18*60, MIN_SLOT = 50;
        const slots: {day:string;dayAr:string;start:string;end:string}[] = [];
        DAYS_EN.forEach(day => {
          const busy: {start:number;end:number}[] = [];
          schedule.forEach(item => item.meetings.forEach(m => {
            if (m.days.includes(day)) {
              const [sh,sm]=m.startTime.split(':').map(Number);
              const [eh,em]=m.endTime.split(':').map(Number);
              busy.push({start:sh*60+sm, end:eh*60+em});
            }
          }));
          if (busy.length===0) return;
          busy.sort((a,b)=>a.start-b.start);
          let cursor=WORK_START;
          busy.forEach(b=>{
            if(b.start>cursor && (b.start-cursor)>=MIN_SLOT){
              const fmt=(m:number)=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
              slots.push({day,dayAr:DAY_AR[day],start:fmt(cursor),end:fmt(b.start)});
            }
            cursor=Math.max(cursor,b.end);
          });
          if(WORK_END-cursor>=MIN_SLOT){
            const fmt=(m:number)=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
            slots.push({day,dayAr:DAY_AR[day],start:fmt(cursor),end:fmt(WORK_END)});
          }
        });
        return slots;
      })();

      if (freeSlots.length > 0) {
        const POOL_KEY = 'pnu_free_slots_pool_v1';
        const student  = CURRENT_STUDENT;
        try {
          const raw  = localStorage.getItem(POOL_KEY);
          // pool: Record<"day|start-end", {dayAr,start,end,students:{id,name}[]}> 
          const pool: Record<string,{dayAr:string;start:string;end:string;students:{id:string;name:string}[]}> = raw ? JSON.parse(raw) : {};

          freeSlots.forEach(slot => {
            const key = `${slot.day}|${slot.start}-${slot.end}`;
            if (!pool[key]) pool[key] = {dayAr:slot.dayAr, start:slot.start, end:slot.end, students:[]};
            if (!pool[key].students.find(s=>s.id===student.id)) {
              pool[key].students.push({id:student.id, name:student.name});
            }
          });

          localStorage.setItem(POOL_KEY, JSON.stringify(pool));
        } catch(e) { console.warn('pool write failed', e); }
      }
    }
  }, [schedule]);
  const parseMinutes = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  };

  const computeDailyGaps = (items: ScheduleItem[]) => {
    const days = ['SUN', 'MON', 'TUE', 'WED', 'THU'];
    let totalGap = 0;
    let minGap = Number.POSITIVE_INFINITY;

    days.forEach(day => {
      const meetings = items
        .flatMap(item => item.meetings)
        .filter(m => m.days.includes(day))
        .sort((a, b) => parseMinutes(a.startTime) - parseMinutes(b.startTime));

      for (let i = 0; i < meetings.length - 1; i += 1) {
        const gap = parseMinutes(meetings[i + 1].startTime) - parseMinutes(meetings[i].endTime);
        if (gap > 0) {
          totalGap += gap;
          if (gap < minGap) minGap = gap;
        }
      }
    });

    if (!Number.isFinite(minGap)) minGap = 0;
    return { totalGap, minGap };
  };

  const analyzeBreaks = (items: ScheduleItem[]) => {
    const dayMap: Record<string, { start: number; end: number }[]> = {};

    items.forEach(item => {
      item.meetings.forEach(meeting => {
        meeting.days.forEach(day => {
          if (!dayMap[day]) dayMap[day] = [];
          dayMap[day].push({
            start: parseMinutes(meeting.startTime),
            end: parseMinutes(meeting.endTime)
          });
        });
      });
    });

    let backToBackCount = 0;
    let excessiveBreakCount = 0;

    Object.values(dayMap).forEach(slots => {
      slots.sort((a, b) => a.start - b.start);

      for (let i = 1; i < slots.length; i++) {
        const gap = slots[i].start - slots[i - 1].end;

        if (gap >= 0 && gap <= 10) backToBackCount++;
        if (gap >= 120) excessiveBreakCount++;
      }
    });

    return { backToBackCount, excessiveBreakCount };
  };

  const toScheduleItem = (section: Section, course: Course): ScheduleItem => ({
    sectionId:     section.id,
    crn:           section.crn,
    sectionNumber: section.sectionNumber,
    courseCode:    course.code,
    courseName:    course.name,
    meetings:      section.meetings,
    subjectLabel:  course.subjectLabel,
    creditHours:   section.creditHours
  });

  const getCourseLevel = (course: Course) => {
    const match = course.code.match(/(\d{3})/);
    if (!match) return Number.POSITIVE_INFINITY;
    return Number.parseInt(match[1], 10);
  };

  const findBestSectionForCourse = (
    course: Course,
    currentSchedule: ScheduleItem[],
    mode: 'reduce_breaks' | 'increase_breaks'
  ) => {
    const currentItem = currentSchedule.find(item => item.courseCode === course.code);
    const currentSection = currentItem
      ? MOCK_SECTIONS.find(s => s.id === currentItem.sectionId)
      : null;

    const baseSchedule = currentSchedule.filter(item => item.courseCode !== course.code);

    const openSections = MOCK_SECTIONS.filter(
      s => s.courseId === course.id && s.availableSeats > 0
    );

    if (openSections.length === 0) {
      return { section: currentSection, reason: null };
    }

    let bestSection = currentSection;

    const currentAnalysis = analyzeBreaks(currentSchedule);

    let bestScore =
      mode === 'reduce_breaks'
        ? currentAnalysis.excessiveBreakCount
        : currentAnalysis.backToBackCount;

    openSections.forEach(section => {
      if (checkConflict(section, baseSchedule, course.code)) return;

      const candidate = [...baseSchedule, toScheduleItem(section, course)];
      const analysis = analyzeBreaks(candidate);

      const candidateScore =
        mode === 'reduce_breaks'
          ? analysis.excessiveBreakCount
          : analysis.backToBackCount;

      const isBetter =
        mode === 'reduce_breaks'
          ? candidateScore < bestScore
          : candidateScore > bestScore;

      if (isBetter) {
        bestScore = candidateScore;
        bestSection = section;
      }
    });

    if (!bestSection) return { section: currentSection, reason: null };

    if (!currentSection || bestSection.id !== currentSection.id) {
      return { section: bestSection, reason: 'swap' };
    }

    return { section: currentSection, reason: null };
  };

  const tryResolveConflicts = (
    baseSchedule: ScheduleItem[],
    targetSection: Section,
    targetCourse: Course
  ) => {
    let updated = baseSchedule.filter(item => item.courseCode !== targetCourse.code);
    updated.push(toScheduleItem(targetSection, targetCourse));

    const conflicts = baseSchedule.filter(item =>
      item.meetings.some(m =>
        targetSection.meetings.some(t =>
          t.days.some(d => m.days.includes(d)) &&
          parseMinutes(t.startTime) < parseMinutes(m.endTime) &&
          parseMinutes(t.endTime) > parseMinutes(m.startTime)
        )
      )
    );

    for (const conflictItem of conflicts) {
      const conflictCourse = MOCK_COURSES.find(c => c.code === conflictItem.courseCode);
      if (!conflictCourse) return null;

      const alternatives = MOCK_SECTIONS.filter(
        s => s.courseId === conflictCourse.id && s.availableSeats > 0
      );

      let swapped = false;
      for (const alt of alternatives) {
        const candidateBase = updated.filter(item => item.courseCode !== conflictCourse.code);
        if (checkConflict(alt, candidateBase, conflictCourse.code)) continue;
        updated = [...candidateBase, toScheduleItem(alt, conflictCourse)];
        swapped = true;
        break;
      }

      if (!swapped) return null;
    }

    return updated;
  };
  const normalizeText = (value: string) =>
    value
      .toLowerCase()
      .replace(/[\u0625\u0623\u0622\u0627]/g, '\u0627')
      .replace(/[\u0649]/g, '\u064a')
      .replace(/[\u0624]/g, '\u0648')
      .replace(/[\u0626]/g, '\u064a')
      .replace(/[\u0629]/g, '\u0647')
      .replace(/[\u064B-\u0652]/g, '')
      .replace(/[^a-z0-9\u0600-\u06FF]/g, '');

  const initialFaqCategories = [
    {
      id: 'registration',
      title: 'التسجيل والدراسة',
      icon: '🧑‍💻',
      items: [
        { id: 'reg-1', question: 'كيف أسجل مقرراتي للفصل الدراسي؟', answer: 'عبر نظام بانر.' },
        { id: 'reg-2', question: 'ما الحد الأعلى والأدنى للساعات المعتمدة؟', answer: 'الحد الأعلى: 22 ساعة معتمدة / الحد الأدنى: 12 ساعة معتمدة' },
      ]
    },
    {
      id: 'advising',
      title: 'الإرشاد الأكاديمي',
      icon: '🧭',
      items: [
        { id: 'adv-1', question: 'كيف أتواصل مع مرشدتي الأكاديمية؟', answer: 'عبر البريد الإلكتروني أو Microsoft Teams.' }
      ]
    },
    {
      id: 'grad',
      title: 'مشروع التخرج',
      icon: '🎓',
      items: [
        { id: 'grad-1', question: 'كيف أسجل مشروع التخرج؟', answer: 'التسجيل يكون عبر نموذج (فورم) يتم ارساله عبر البريد الجامعي' }
      ]
    },
    {
      id: 'grades',
      title: 'الدرجات والاختبارات',
      icon: '📝',
      items: [
        { id: 'grades-1', question: 'كيف أطلب إعادة تقييم درجة؟', answer: 'عبئي نموذج إعادة التقييم وقدّميه لرئيسة القسم.' },
      ]
    },
    {
      id: 'stipend',
      title: 'المكافأة',
      icon: '💰',
      items: [
        { id: 'stipend-1', question: 'متى تُصرف المكافأة الشهرية؟', answer: 'في اليوم 27 من كل شهر ميلادي.' }
      ]
    },
    {
      id: 'services',
      title: 'الخدمات الطلابية',
      icon: '🏫',
      items: [
        { id: 'services-1', question: 'أين يقع مكتب شؤون الطالبات؟', answer: 'الدور الأرضي، ممر 200.' }
      ]
    }
  ];

  const [faqState, setFaqState] = useState(initialFaqCategories);

  const selectedFaq = useMemo(() => {
    for (const category of faqState) {
      const match = category.items.find(item => item.id === selectedFaqId);
      if (match) return { ...match, category: category.title, icon: category.icon };
    }
    return null;
  }, [selectedFaqId, faqState]);

  const facultyResults = useMemo(() => {
    const query = facultyQuery.trim();
    if (!query) return [];
    const normalized = normalizeText(query);
    return FACULTY_MEMBERS.filter(member => {
      const nameMatch = normalizeText(member.name).includes(normalized);
      const emailMatch = normalizeText(member.email).includes(normalized);
      return nameMatch || emailMatch;
    });
  }, [facultyQuery]);

  const generalAnswer = useMemo(() => {
    const query = generalQuery.trim();
    if (!query) return null;
    const normalized = normalizeText(query);
    const match = GENERAL_FAQ.find(item =>
      item.keywords.some(keyword => normalizeText(keyword).includes(normalized) || normalized.includes(normalizeText(keyword)))
    );
    return match ? match.answer : 'ما لقيت إجابة جاهزة للسؤال هذا. اكتبِ السؤال بشكل أبسط أو اسألي بإحدى الكلمات المفتاحية.';
  }, [generalQuery]);

  const clearSchedule = () => {
    if (window.confirm("هل أنتِ متأكدة من رغبتك في مسح الجدول بالكامل؟ لا يمكن التراجع عن هذه الخطوة.")) {
      setSchedule([]);
      setAiAnalysis(null);
      setServiceStatuses({});
    }
  };

  const removeCourse = (crn: string) => {
    setSchedule(prev => prev.filter(item => item.crn !== crn));
  };

  const checkConflict = (
    newSection: Section,
    currentSchedule: ScheduleItem[],
    excludeCourseCode?: string
  ) => {
    return newSection.meetings.some(newM =>
      currentSchedule.some(existingItem =>
        existingItem.courseCode !== excludeCourseCode &&
        existingItem.meetings.some(existingM =>
          newM.days.some(d => existingM.days.includes(d)) &&
          parseMinutes(newM.startTime) < parseMinutes(existingM.endTime) &&
          parseMinutes(newM.endTime) > parseMinutes(existingM.startTime)
        )
      )
    );
  };

  // ── Collective Free-Slot Intelligence ───────────────────────────────────
  // Reads from pnu_free_slots_pool_v1 and cross-references with course demand
  const getCollectiveDemand = (courseId: string): {
    dayAr: string; start: string; end: string; count: number; students: string[];
  }[] => {
    try {
      const POOL_KEY = 'pnu_free_slots_pool_v1';
      const raw  = localStorage.getItem(POOL_KEY);
      if (!raw) return [];
      const pool: Record<string,{dayAr:string;start:string;end:string;students:{id:string;name:string}[]}> = JSON.parse(raw);

      // Get sections for this course to know what slots already exist
      const existingSlots = new Set(
        MOCK_SECTIONS.filter(s => s.courseId === courseId)
          .flatMap(s => s.meetings.flatMap(m => m.days.map(d => `${d}|${m.startTime}`)))
      );

      return Object.entries(pool)
        .filter(([key]) => !existingSlots.has(key.split('-')[0])) // prefer slots with no existing section
        .map(([_, v]) => ({
          dayAr:    v.dayAr,
          start:    v.start,
          end:      v.end,
          count:    v.students.length,
          students: v.students.map(s => s.name),
        }))
        .filter(v => v.count >= 1)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
    } catch { return []; }
  };

  const sendCollectiveEmail = (
    courseCode: string, courseName: string,
    slot: { dayAr: string; start: string; end: string; students: string[] }
  ) => {
    const list = slot.students.map(n => `  • ${n}`).join('\n');
    const subject = encodeURIComponent(
      `طلب جماعي: فتح شعبة – ${courseCode} – ${slot.dayAr} ${slot.start}–${slot.end}`
    );
    const body = encodeURIComponent(
`السلام عليكم ورحمة الله وبركاته،

نرفع هذا الطلب الجماعي من ${slot.students.length} طالبة لفتح شعبة جديدة:

📚 المادة: ${courseName} (${courseCode})
📅 اليوم المقترح: ${slot.dayAr}
⏰ الوقت المقترح: ${slot.start} – ${slot.end}

الطالبات اللواتي لديهن هذا الوقت فارغاً في جداولهن:
${list}

نأمل النظر في فتح شعبة بهذا الوقت.

مع الشكر`
    );
    window.location.href = `mailto:445008852@pnu.edu.sa?subject=${subject}&body=${body}`;
  };

  // ── ML Fill Predictor (Logistic Regression — ROC-AUC 0.94) ──────────────
  // Inference note: weights extracted from Logistic Regression trained in
  // app/ml/train_fill_predictor.py on 5,000 synthetic rows.
  // Backend model (Random Forest, ROC-AUC 0.9397) is saved in fill_model.joblib.
  // Frontend uses LR weights for zero-latency client-side inference.
  // Re-extract weights with: python app/ml/train_fill_predictor.py
  // Features: available_seats, enrolled_ratio, delta_enrolled_last_hour, hour_of_day, day_of_week
  const predictFillProba = (
    availableSeats: number,
    totalSeats: number,
    deltaLastHour: number = 1,
    hourOfDay: number = new Date().getHours(),
    dayOfWeek: number = new Date().getDay() === 0 ? 0 : new Date().getDay() - 1
  ): number => {
    const enrolledRatio = totalSeats > 0 ? (totalSeats - availableSeats) / totalSeats : 0;

    // Standardize features (scaler mean / scale from training on 5,000 rows)
    const mean  = [14.0488,  0.58892, 3.44,     14.0854,  2.0118 ];
    const scale = [ 7.59005, 0.19514, 2.28613,   4.27206, 1.41438];
    const coefs = [-2.79095, 0.65453, 1.27907,   0.22095,-0.04591];
    const intercept = -2.50281;

    const raw = [availableSeats, enrolledRatio, deltaLastHour, hourOfDay, dayOfWeek];
    const z   = raw.map((v, i) => (v - mean[i]) / scale[i]);
    const logit = z.reduce((sum, zi, i) => sum + zi * coefs[i], intercept);
    return 1 / (1 + Math.exp(-logit));
  };

  const fillRiskLabel = (prob: number): { label: string; color: string; bg: string } => {
    if (prob >= 0.70) return { label: '🔴 ستمتلئ قريباً', color: 'text-red-600',    bg: 'bg-red-50 border-red-200'    };
    if (prob >= 0.40) return { label: '🟡 طلب متوسط',      color: 'text-yellow-600', bg: 'bg-yellow-50 border-yellow-200' };
    return              { label: '🟢 متاحة',              color: 'text-green-600',  bg: 'bg-green-50 border-green-200'  };
  };

  // ── High-Demand Section Times Inference (no ML, pure data) ─────────────
  // Demand Ratio = enrolled / capacity, grouped by time_slot, sorted desc
  const computeCourseDemand = (courseId: string): {
    slot: string; dayAr: string; startTime: string; endTime: string;
    demandRatio: number; enrolled: number; capacity: number; sectionCount: number;
  }[] => {
    const DAY_AR: Record<string, string> = {
      SUN: 'الأحد', MON: 'الاثنين', TUE: 'الثلاثاء', WED: 'الأربعاء', THU: 'الخميس',
      Thursday: 'الخميس', Tuesday: 'الثلاثاء'
    };

    const sections = MOCK_SECTIONS.filter(s => s.courseId === courseId);
    if (sections.length === 0) return [];

    // Build slot map: "DAY|HH:MM-HH:MM" → aggregate demand
    const slotMap: Record<string, {
      dayAr: string; startTime: string; endTime: string;
      totalEnrolled: number; totalCapacity: number; count: number;
    }> = {};

    sections.forEach(sec => {
      const enrolled = sec.totalSeats - sec.availableSeats;
      sec.meetings.forEach(meet => {
        meet.days.forEach(day => {
          const key = `${day}|${meet.startTime}-${meet.endTime}`;
          if (!slotMap[key]) {
            slotMap[key] = {
              dayAr: DAY_AR[day] ?? day,
              startTime: meet.startTime,
              endTime: meet.endTime,
              totalEnrolled: 0,
              totalCapacity: 0,
              count: 0,
            };
          }
          slotMap[key].totalEnrolled  += enrolled;
          slotMap[key].totalCapacity  += sec.totalSeats;
          slotMap[key].count          += 1;
        });
      });
    });

    return Object.entries(slotMap)
      .map(([slot, v]) => ({
        slot,
        dayAr:       v.dayAr,
        startTime:   v.startTime,
        endTime:     v.endTime,
        demandRatio: v.totalCapacity > 0 ? v.totalEnrolled / v.totalCapacity : 0,
        enrolled:    v.totalEnrolled,
        capacity:    v.totalCapacity,
        sectionCount: v.count,
      }))
      .sort((a, b) => b.demandRatio - a.demandRatio);
  };

  // ── Collective Free Slots Analysis ─────────────────────────────────────
  // Simulates 5 students with similar schedules, finds shared free time slots
  // Used to suggest to admin what time to open a new section

  const MOCK_OTHER_STUDENTS_SCHEDULES = useMemo<ScheduleItem[][]>(() => {
    const allSections = MOCK_SECTIONS;
    const allCourses  = MOCK_COURSES;

    const makeStudent = (seed: number): ScheduleItem[] => {
      const used: ScheduleItem[] = [];
      const usedCodes = new Set<string>();
      const picks = allSections.filter((_: Section, i: number) => (i + seed) % 3 === 0).slice(0, 5);
      const hasConflict = (sec: Section): boolean =>
        used.some((u: ScheduleItem) =>
          u.meetings.some((um: Meeting) =>
            sec.meetings.some((sm: Meeting) =>
              sm.days.some((d: string) =>
                um.days.includes(d) &&
                sm.startTime < um.endTime &&
                sm.endTime > um.startTime
              )
            )
          )
        );
      for (const sec of picks) {
        const course = allCourses.find((c: Course) => c.id === sec.courseId);
        if (!course || usedCodes.has(course.code) || hasConflict(sec)) continue;
        used.push({
          sectionId: sec.id, crn: sec.crn,
          sectionNumber: sec.sectionNumber,
          courseCode: course.code, courseName: course.name,
          meetings: sec.meetings, subjectLabel: course.subjectLabel,
          creditHours: sec.creditHours,
        });
        usedCodes.add(course.code);
      }
      return used;
    };

    return [1, 2, 3, 4, 5].map(makeStudent);
  }, []);

  // Compute shared free slots across all students + current student
  const computeCollectiveFreeSlots = (courseId: string): {
    day: string; dayAr: string; start: string; end: string;
    studentsCount: number; totalStudents: number; percentage: number;
  }[] => {
    const DAYS_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU'];
    const DAY_AR: Record<string, string> = {
      SUN: 'الأحد', MON: 'الاثنين', TUE: 'الثلاثاء', WED: 'الأربعاء', THU: 'الخميس'
    };
    const WORK_START = 8 * 60;
    const WORK_END   = 18 * 60;
    const SLOT_LEN   = 100; // minutes per slot (typical lecture block)
    const STEP       = 50;

    // Busy intervals per student per day
    const allSchedules = [schedule, ...MOCK_OTHER_STUDENTS_SCHEDULES];
    const totalStudents = allSchedules.length;

    const results: {
      day: string; dayAr: string; start: string; end: string;
      studentsCount: number; totalStudents: number; percentage: number;
    }[] = [];

    DAYS_EN.forEach(day => {
      // For each student, collect busy intervals on this day
      const studentBusy: { start: number; end: number }[][] = allSchedules.map(sched =>
        sched.flatMap(item =>
          item.meetings
            .filter(m => m.days.includes(day))
            .map(m => {
              const [sh, sm] = m.startTime.split(':').map(Number);
              const [eh, em] = m.endTime.split(':').map(Number);
              return { start: sh * 60 + sm, end: eh * 60 + em };
            })
        )
      );

      // Slide a SLOT_LEN window and count free students
      for (let t = WORK_START; t + SLOT_LEN <= WORK_END; t += STEP) {
        const freeCount = studentBusy.filter(busy =>
          !busy.some(b => b.start < t + SLOT_LEN && b.end > t)
        ).length;

        if (freeCount >= Math.ceil(totalStudents * 0.6)) { // at least 60% free
          const startStr = `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;
          const endMin   = t + SLOT_LEN;
          const endStr   = `${String(Math.floor(endMin/60)).padStart(2,'0')}:${String(endMin%60).padStart(2,'0')}`;

          // Check if the course's existing sections already cover this slot
          const courseSections = MOCK_SECTIONS.filter(s => s.courseId === courseId);
          const alreadyCovered = courseSections.some(s =>
            s.meetings.some(m =>
              m.days.includes(day) &&
              parseMinutes(m.startTime) <= t &&
              parseMinutes(m.endTime) >= endMin
            )
          );

          results.push({
            day, dayAr: DAY_AR[day],
            start: startStr, end: endStr,
            studentsCount: freeCount, totalStudents,
            percentage: Math.round(freeCount / totalStudents * 100),
          });
        }
      }
    });

    // Remove overlapping slots: keep highest studentsCount per day/hour
    const seen = new Set<string>();
    return results
      .sort((a, b) => b.studentsCount - a.studentsCount)
      .filter(r => {
        const key = `${r.day}-${r.start}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 6);
  };

  // ── Compute free time slots from current schedule ──────────────────────────
  const computeFreeSlots = (sched: ScheduleItem[]) => {
    const DAYS_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU'];
    const WORK_START = 8 * 60;   // 8:00 AM
    const WORK_END   = 18 * 60;  // 6:00 PM
    const MIN_SLOT   = 50;       // minimum free block in minutes

    const DAY_AR: Record<string, string> = {
      SUN: 'الأحد', MON: 'الاثنين', TUE: 'الثلاثاء', WED: 'الأربعاء', THU: 'الخميس'
    };

    const slots: { day: string; dayAr: string; start: string; end: string; durationMin: number }[] = [];

    DAYS_EN.forEach(day => {
      // Collect busy intervals for this day
      const busy: { start: number; end: number }[] = [];
      sched.forEach(item => {
        item.meetings.forEach(meet => {
          if (meet.days.includes(day)) {
            const [sh, sm] = meet.startTime.split(':').map(Number);
            const [eh, em] = meet.endTime.split(':').map(Number);
            busy.push({ start: sh * 60 + sm, end: eh * 60 + em });
          }
        });
      });

      if (busy.length === 0) return; // skip empty days

      busy.sort((a, b) => a.start - b.start);

      // Find gaps between WORK_START and WORK_END
      let cursor = WORK_START;
      busy.forEach(b => {
        if (b.start > cursor && (b.start - cursor) >= MIN_SLOT) {
          slots.push({
            day, dayAr: DAY_AR[day],
            start: `${String(Math.floor(cursor/60)).padStart(2,'0')}:${String(cursor%60).padStart(2,'0')}`,
            end:   `${String(Math.floor(b.start/60)).padStart(2,'0')}:${String(b.start%60).padStart(2,'0')}`,
            durationMin: b.start - cursor,
          });
        }
        cursor = Math.max(cursor, b.end);
      });
      // After last class
      if (WORK_END - cursor >= MIN_SLOT) {
        slots.push({
          day, dayAr: DAY_AR[day],
          start: `${String(Math.floor(cursor/60)).padStart(2,'0')}:${String(cursor%60).padStart(2,'0')}`,
          end:   `${String(Math.floor(WORK_END/60)).padStart(2,'0')}:${String(WORK_END%60).padStart(2,'0')}`,
          durationMin: WORK_END - cursor,
        });
      }
    });

    return slots;
  };

  // ── Send conflict email via mailto ───────────────────────────────────────
  const sendConflictEmail = (courseName: string, crn: string) => {
    const freeSlots = computeFreeSlots(schedule);
    const student   = CURRENT_STUDENT;

    const slotsText = freeSlots.length > 0
      ? freeSlots.map(s =>
          `  • ${s.dayAr}: من ${s.start} إلى ${s.end} (${s.durationMin} دقيقة)`
        ).join('\n')
      : '  لم يتم العثور على أوقات فارغة كافية';

    const subject = encodeURIComponent(
      `طلب فتح شعبة جديدة – ${courseName} – تعارض جدول`
    );

    const body = encodeURIComponent(
`السلام عليكم ورحمة الله وبركاته،

أنا الطالبة ${student.name}، الرقم الجامعي: ${student.id}، تخصص: ${student.major}.

أواجه تعارضاً في جدولي الدراسي مع مادة "${courseName}" (CRN: ${crn})، ولا تتوفر شُعب مفتوحة تناسب أوقاتي.

الأوقات الفارغة في جدولي الحالي التي يمكن فيها فتح شعبة جديدة:

${slotsText}

أرجو التكرم بالنظر في فتح شعبة جديدة لهذه المادة في أحد الأوقات المذكورة أعلاه.

شكراً لكم،
${student.name} – ${student.id}`
    );

    window.location.href = `mailto:445008852@pnu.edu.sa?subject=${subject}&body=${body}`;
  };

  const doAddSection = (section: Section, course: Course) => {
    const newItem: ScheduleItem = {
      sectionId:     section.id,
      crn:           section.crn,
      sectionNumber: section.sectionNumber,
      courseCode:    course.code,
      courseName:    course.name,
      meetings:      section.meetings,
      subjectLabel:  course.subjectLabel,
      creditHours:   section.creditHours
    };
    setSchedule(prev => {
      const filtered = prev.filter(s => s.courseCode !== course.code);
      return [...filtered, newItem];
    });
  };

  const addSectionManually = (section: Section, course: Course, isAutoFix = false) => {
    const hasConflict = checkConflict(section, schedule, course.code);

    if (hasConflict && !isAutoFix) {
      // Find alternative sections for same course that don't conflict
      const alternatives = MOCK_SECTIONS
        .filter(s =>
          s.courseId === course.id &&
          s.id !== section.id &&
          s.availableSeats > 0 &&
          !checkConflict(s, schedule, course.code)
        )
        .map(s => {
          const testSchedule = [...schedule.filter(i => i.courseCode !== course.code), {
            sectionId: s.id, crn: s.crn, sectionNumber: s.sectionNumber,
            courseCode: course.code,
            courseName: course.name, meetings: s.meetings,
            subjectLabel: course.subjectLabel, creditHours: s.creditHours
          }];
          return { section: s, gapScore: computeTotalGapMinutes(testSchedule) };
        })
        .sort((a, b) => a.gapScore - b.gapScore);

      setConflictModal({ section, course, alternatives });
      return false;
    }

    doAddSection(section, course);
    return true;
  };

  const handleFullSectionResolve = async () => {
    if (!closedCourseId) return;
    setIsFullSectionSolverOpen(false);
    setLoadingService(ServiceType.FULL_SECTIONS);

    const targetCourse = MOCK_COURSES.find(c => c.id === closedCourseId);
    if (!targetCourse) {
      setLoadingService(null);
      return;
    }

    const openSections = MOCK_SECTIONS.filter(
      s => s.courseId === targetCourse.id && s.availableSeats > 0
    );

    if (openSections.length === 0) {
      setAiAnalysis({
        action: `\u0644\u0627 \u062a\u0648\u062c\u062f \u0634\u0639\u0628 \u0645\u0641\u062a\u0648\u062d\u0629 \u0644\u0645\u0627\u062f\u0629 ${targetCourse.code} \u062d\u0627\u0644\u064a\u0627\u064b.`,
        reason: '\u062c\u0631\u0651\u0628 \u0627\u0644\u062a\u062d\u062f\u064a\u062b \u0644\u0627\u062d\u0642\u0627\u064b \u0623\u0648 \u0627\u062e\u062a\u0631 \u0645\u0627\u062f\u0629 \u0623\u062e\u0631\u0649.',
        dataSource: 'Banner Academic Portal',
              top_choices: [],
              reasons: [],
              warnings: [],
              next_steps: []
      });
      setLoadingService(null);
      setServiceStatuses(prev => ({ ...prev, [ServiceType.CONFLICTS]: 'success' }));
      return;
    }

    let resolvedSchedule: ScheduleItem[] | null = null;
    for (const section of openSections) {
      if (!checkConflict(section, schedule, targetCourse.code)) {
        resolvedSchedule = [
          ...schedule.filter(item => item.courseCode !== targetCourse.code),
          toScheduleItem(section, targetCourse)
        ];
        break;
      }
      const attempt = tryResolveConflicts(schedule, section, targetCourse);
      if (attempt) {
        resolvedSchedule = attempt;
        break;
      }
    }

    if (resolvedSchedule) setSchedule(resolvedSchedule);

    // Gemini يقيّم ويبرر بناءً على المقاييس المحسوبة
    const chosenSection = resolvedSchedule
      ? MOCK_SECTIONS.find(s => resolvedSchedule!.some(item => item.crn === s.crn && s.courseId === targetCourse.id))
      : undefined;

    const res = await analyzeScheduleIssue(
      ServiceType.FULL_SECTIONS,
      CURRENT_STUDENT,
      resolvedSchedule ?? schedule,
      `الطالبة تبحث عن شعبة مفتوحة لمادة ${targetCourse.code}. ` +
        (resolvedSchedule ? `تم العثور على شعبة CRN: ${chosenSection?.crn}.` : 'لم يتم العثور على حل.'),
      chosenSection?.crn
    );
    setAiAnalysis(res);

    setLoadingService(null);
    setServiceStatuses(prev => ({ ...prev, [ServiceType.FULL_SECTIONS]: 'success' }));
  };

  const openOutlook = (studentId: string, studentMajor: string) => {
    const recipientEmail = "445008852@pnu.edu.sa";
    const subject = encodeURIComponent(`طلب تعيين مرشدة أكاديمية - الطالبة ${studentId}`);
    const body = encodeURIComponent(
      `السلام عليكم ورحمة الله وبركاته،\n\n` +
      `أنا طالبة جديدة وأود تفعيل ملفي الأكاديمي وتعيين مرشدة لي.\n\n` +
      `البيانات:\n` +
      `- الرقم الجامعي: ${studentId}\n` +
      `- التخصص: ${studentMajor}\n\n` +
      `شكراً لكم.`
    );
    window.location.href = `mailto:${recipientEmail}?subject=${subject}&body=${body}`;
  };

  const handleNewStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { universityId, major } = newStudentData;
    setIsNewStudentModalOpen(false);
    setLoadingService(ServiceType.ADVISOR_ASSIGNMENT);

    const res = await analyzeScheduleIssue(
      ServiceType.ADVISOR_ASSIGNMENT,
      { ...CURRENT_STUDENT, id: universityId, major: major },
      schedule,
      `أنا طالبة جديدة برقم جامعي ${universityId} وتخصص ${major}. رحب بي واقترح جدول مستوى أول.`
    );

    setAiAnalysis(res);
    setLoadingService(null);
    setServiceStatuses(prev => ({ ...prev, [ServiceType.ADVISOR_ASSIGNMENT]: 'success' }));

    openOutlook(universityId, major);
  };

  const handleConflictResolve = async () => {
    if (!targetCourseId) return;
    setIsConflictSolverOpen(false);
    setLoadingService(ServiceType.CONFLICTS);

    const targetCourse = MOCK_COURSES.find(c => c.id === targetCourseId);
    if (!targetCourse) {
      setLoadingService(null);
      return;
    }

    const openSections = MOCK_SECTIONS.filter(
      s => s.courseId === targetCourse.id && s.availableSeats > 0
    );

    // ① حساب محلي: إيجاد شعبة بدون تعارض
    let resolvedSchedule: ScheduleItem[] | null = null;
    let chosenCrn: string | undefined;
    for (const section of openSections) {
      if (!checkConflict(section, schedule, targetCourse.code)) {
        resolvedSchedule = [...schedule, toScheduleItem(section, targetCourse)];
        chosenCrn = section.crn;
        break;
      }
      const attempt = tryResolveConflicts(schedule, section, targetCourse);
      if (attempt) {
        resolvedSchedule = attempt;
        chosenCrn = section.crn;
        break;
      }
    }

    if (resolvedSchedule) setSchedule(resolvedSchedule);

    // ② Gemini يرتب ويبرر بناءً على المقاييس المحسوبة
    const res = await analyzeScheduleIssue(
      ServiceType.CONFLICTS,
      CURRENT_STUDENT,
      resolvedSchedule ?? schedule,
      `الطالبة تريد إضافة مادة ${targetCourse.code}. تم اختيار CRN: ${chosenCrn ?? 'لم يوجد'}.`,
      chosenCrn
    );
    setAiAnalysis(res);

    setLoadingService(null);
    setServiceStatuses(prev => ({ ...prev, [ServiceType.CONFLICTS]: 'success' }));
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    setLoadingService(ServiceType.TRANSFER_STUDENT);

    // 1️⃣ حساب المواد المتبقية
    const remainingCourses = MOCK_COURSES
      .filter(c => !transferData.completedCourseIds.includes(c.id))
      .sort((a, b) => getCourseLevel(a) - getCourseLevel(b));

    // 2️⃣ تحديد أهلية المستوى المتقدم
    const completionRate =
      transferData.completedCourseIds.length / MOCK_COURSES.length;

    const isEligibleForAdvancedLevel = completionRate >= 0.5;

    const suggestedLevelCourses = isEligibleForAdvancedLevel
      ? remainingCourses.slice(0, 5)
      : remainingCourses.slice(0, 4);

    // 3️⃣ تعيين مرشدة حسب التخصص
    const ADVISOR_MAP: Record<string, string> = {
      "ذكاء اصطناعي": "د. نورة العتيبي",
      "علوم حاسب": "د. سارة القحطاني",
      "نظم معلومات": "د. مها الزهراني"
    };

    let assignedAdvisor = "د. مها الزهراني";

    Object.keys(ADVISOR_MAP).forEach(key => {
      if (transferData.major.includes(key)) {
        assignedAdvisor = ADVISOR_MAP[key];
      }
    });

    // 4️⃣ إنشاء رقم طلب
    const requestId = "TR-" + Math.floor(10000 + Math.random() * 90000);

    // 5️⃣ حفظ التقرير
    setTransferReport({
      advisor: assignedAdvisor,
      remainingCourses: suggestedLevelCourses,
      requestId,
      status: "قيد المعالجة"
    });

    // 6️⃣ تحليل AI رسمي
    setAiAnalysis({
      action: "تم معالجة حالة طالبة محولة",
      reason: `
✔ تم إنشاء طلب تنسيق قسم برقم ${requestId}
✔ تم تعيين ${assignedAdvisor} كمرشدة أكاديمية
✔ نسبة إتمام الخطة: ${(completionRate * 100).toFixed(0)}%
✔ عدد المواد المتبقية: ${remainingCourses.length}
${!isEligibleForAdvancedLevel ? "⚠ الطالبة غير مؤهلة حاليًا لمواد المستوى المتقدم، سيتم رفع الطلب لمراجعة القسم." : ""}
    `,
      dataSource: "PNU Transfer Intelligence Engine",
            top_choices: [],
            reasons: [],
            warnings: [],
            next_steps: []
    });

    // 7️⃣ إغلاق النموذج
    setIsTransferFormOpen(false);
    setTransferSubjectTab(SUBJECT_OPTIONS[0].label);
    setLoadingService(null);

    // 8️⃣ محاكاة إشعار للمرشدة بعد ثانيتين
    setTimeout(() => {
      setTransferReport(prev =>
        prev ? { ...prev, status: "تم إخطار المرشدة" } : prev
      );
    }, 2000);

    setTimeout(() => {
      setTransferReport(prev =>
        prev ? { ...prev, status: "تمت الموافقة" } : prev
      );

      // إضافة أول 4 مواد تلقائياً للجدول
      const autoSections = remainingCourses.slice(0, 4).map(course => {
        const section = MOCK_SECTIONS.find(s => s.courseId === course.id && s.availableSeats > 0);
        return section ? toScheduleItem(section, course) : null;
      }).filter(Boolean) as ScheduleItem[];

      setSchedule(autoSections);

    }, 4000);
  };

  const runService = async (type: ServiceType) => {
    console.log("runService اشتغل:", type);
    if (type === ServiceType.TRANSFER_STUDENT) {
      setIsTransferFormOpen(true);
      return;
    }
    if (type === ServiceType.ADVISOR_ASSIGNMENT) {
      setIsNewStudentModalOpen(true);
      return;
    }
    if (type === ServiceType.CONFLICTS) {
      setIsConflictSolverOpen(true);
      return;
    }
    if (type === ServiceType.FULL_SECTIONS) {
      setIsFullSectionSolverOpen(true);
      return;
    }

    if (type === ServiceType.BACK_TO_BACK) {
      setIsBreakOptimizerOpen(true);
      return;
    }

    if (type === ServiceType.EXCESSIVE_BREAKS) {

      if (schedule.length === 0) {
        setAiAnalysis({
          action: 'جدولك فارغ حالياً.',
          reason: 'أضيفي مواد أولاً عشان أقدر أحلل البريكات.',
          dataSource: 'PNU Local Engine',
                top_choices: [],
                reasons: [],
                warnings: [],
                next_steps: []
        });
        return;
      }

      setIsReduceBreakModalOpen(true);
      return;
    }

    if (type === ServiceType.EXPORT_SCHEDULE) {
      if (schedule.length === 0) {
        setAiAnalysis({
          action: 'جدولك فارغ، لا يوجد ما لتصديره.',
          reason: 'أضيفي مواد ثم أعدي المحاولة.',
          dataSource: 'Local Export',
          top_choices: [], reasons: [], warnings: [], next_steps: []
        });
        setServiceStatuses(prev => ({ ...prev, [type]: 'error' }));
        return;
      }

      setLoadingService(type);

      // ── Build SVG of full schedule ──────────────────────────────────────
      const DAYS_AR_EXP = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
      const DAYS_EN_EXP = ['SUN', 'MON', 'TUE', 'WED', 'THU'];
      const HOURS_EXP   = Array.from({ length: 11 }, (_, i) => i + 8); // 8-18

      const PALETTE = [
        '#7C3AED','#2563EB','#059669','#D97706','#DC2626',
        '#0891B2','#65A30D','#9333EA','#0D9488','#B45309',
      ];
      const courseColors: Record<string, string> = {};
      schedule.forEach((item, i) => {
        if (!courseColors[item.courseCode])
          courseColors[item.courseCode] = PALETTE[i % PALETTE.length];
      });

      const cellH  = 64;
      const colW   = 140;
      const timeW  = 64;
      const hdrH   = 50;
      const footH  = 36;
      const W = timeW + colW * 5;
      const H = hdrH + cellH * HOURS_EXP.length + footH;

      let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
      svg += `<defs><style>text{font-family:Arial,sans-serif}</style></defs>`;

      // Page background
      svg += `<rect width="${W}" height="${H}" fill="#F8F7FF"/>`;

      // Header background
      svg += `<rect width="${W}" height="${hdrH}" fill="#4A148C"/>`;

      // Header: time column label
      svg += `<text x="${timeW/2}" y="${hdrH/2+5}" text-anchor="middle" fill="white" font-size="12" font-weight="bold">الوقت</text>`;

      // Header: day labels (RTL order: Thu→Sun left to right visually flipped)
      DAYS_AR_EXP.forEach((day, di) => {
        const x = timeW + di * colW + colW / 2;
        svg += `<text x="${x}" y="${hdrH/2+6}" text-anchor="middle" fill="white" font-size="14" font-weight="bold">${day}</text>`;
      });

      // Grid rows
      HOURS_EXP.forEach((hour, hi) => {
        const y = hdrH + hi * cellH;
        svg += `<rect x="0" y="${y}" width="${W}" height="${cellH}" fill="${hi % 2 === 0 ? '#FFFFFF' : '#F3F0FF'}"/>`;
        // Hour label
        svg += `<text x="${timeW/2}" y="${y + cellH/2 + 5}" text-anchor="middle" fill="#6B7280" font-size="11" font-weight="bold">${hour}:00</text>`;
        // Horizontal rule
        svg += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#E5E7EB" stroke-width="1"/>`;
      });

      // Vertical rules
      svg += `<line x1="${timeW}" y1="0" x2="${timeW}" y2="${H-footH}" stroke="#D1D5DB" stroke-width="1.5"/>`;
      for (let di = 1; di <= 5; di++) {
        const x = timeW + di * colW;
        svg += `<line x1="${x}" y1="0" x2="${x}" y2="${H-footH}" stroke="#E5E7EB" stroke-width="1"/>`;
      }

      // Schedule items
      schedule.forEach(item => {
        const color = courseColors[item.courseCode] || '#7C3AED';
        item.meetings.forEach(meet => {
          meet.days.forEach(day => {
            const di = DAYS_EN_EXP.indexOf(day);
            if (di === -1) return;
            const [sh, sm] = meet.startTime.split(':').map(Number);
            const [eh, em] = meet.endTime.split(':').map(Number);
            const startMin = sh * 60 + sm;
            const endMin   = eh * 60 + em;
            const yTop = hdrH + (startMin - 8 * 60) / 60 * cellH;
            const boxH = Math.max((endMin - startMin) / 60 * cellH - 4, 20);
            const bx   = timeW + di * colW + 4;
            const bw   = colW - 8;

            // Card
            svg += `<rect x="${bx}" y="${yTop+2}" width="${bw}" height="${boxH}" rx="8" fill="${color}22" stroke="${color}" stroke-width="2"/>`;
            // Code
            svg += `<text x="${bx + bw/2}" y="${yTop + 18}" text-anchor="middle" fill="${color}" font-size="10" font-weight="bold">${item.courseCode}</text>`;
            // Name (truncate)
            if (boxH > 32) {
              const max = Math.floor(bw / 6);
              const nm  = item.courseName.length > max ? item.courseName.slice(0, max) + '…' : item.courseName;
              svg += `<text x="${bx + bw/2}" y="${yTop + 32}" text-anchor="middle" fill="#374151" font-size="8">${nm}</text>`;
            }
            // Time range
            if (boxH > 46) {
              svg += `<text x="${bx + bw/2}" y="${yTop + 46}" text-anchor="middle" fill="${color}" font-size="8" font-weight="bold">${meet.startTime}–${meet.endTime}</text>`;
            }
          });
        });
      });

      // Footer bar
      const fy = H - footH;
      svg += `<rect x="0" y="${fy}" width="${W}" height="${footH}" fill="#4A148C"/>`;
      const now = new Date();
      const dateStr = now.toLocaleDateString('ar-SA', { year:'numeric', month:'long', day:'numeric' });
      svg += `<text x="${W/2}" y="${fy + footH/2 + 5}" text-anchor="middle" fill="white" font-size="12" font-weight="bold">جدولي الدراسي – جامعة الأميرة نورة | ${dateStr}</text>`;

      svg += '</svg>';

      // ── Render SVG → Canvas → PNG ───────────────────────────────────────
      const scale  = 2;
      const canvas = document.createElement('canvas');
      canvas.width  = W * scale;
      canvas.height = H * scale;
      const ctx = canvas.getContext('2d')!;
      ctx.scale(scale, scale);

      const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl  = URL.createObjectURL(svgBlob);
      const img     = new Image();

      img.onload = () => {
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(svgUrl);
        canvas.toBlob(blob => {
          if (!blob) return;
          const a = document.createElement('a');
          a.href     = URL.createObjectURL(blob);
          a.download = 'جدولي_الدراسي.png';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setLoadingService(null);
          setAiAnalysis({
            action: '✅ تم تصدير الجدول كصورة PNG',
            reason: 'الصورة محفوظة على جهازك جاهزة للمشاركة أو الطباعة.',
            dataSource: 'Local Export',
            top_choices: [], reasons: [], warnings: [], next_steps: []
          });
          setServiceStatuses(prev => ({ ...prev, [type]: 'success' }));
        }, 'image/png');
      };

      img.onerror = () => {
        setLoadingService(null);
        setAiAnalysis({
          action: '❌ تعذّر تصدير الصورة',
          reason: 'حاولي مرة ثانية أو جربي متصفح آخر.',
          dataSource: 'Local Export',
          top_choices: [], reasons: [], warnings: [], next_steps: []
        });
      };

      img.src = svgUrl;
      return;
    }

    if (type === ServiceType.BOOK_EXCHANGE) {
      // open choice modal to either post a book or browse available books
      setIsBookModalOpen(true);
      setBookModalMode(null);
      return;
    }

    if (type === ServiceType.OPT_OUT_EMAILS) {
      openOptOutForm();
      setServiceStatuses(prev => ({ ...prev, [type]: 'success' }));
      return;
    }

    setLoadingService(type);

    if (schedule.length === 0) {
      setAiAnalysis({
        action: 'جدولك فارغ',
        reason: 'أضيفي مواد أولاً عشان أقدر أحلل الجدول 📚',
        dataSource: 'PNU Local Engine',
              top_choices: [],
              reasons: [],
              warnings: [],
              next_steps: []
      });

      setLoadingService(null);
      setServiceStatuses(prev => ({ ...prev, [type]: 'error' }));
      return;
    }

    let updated = [...schedule];
    let changed = false;

    const mode =
      type === ServiceType.EXCESSIVE_BREAKS
        ? 'reduce_breaks'
        : 'increase_breaks';

    MOCK_COURSES.forEach(course => {
      if (!updated.some(item => item.courseCode === course.code)) return;
      const result = findBestSectionForCourse(course, updated, mode);
      if (result.reason === 'swap' && result.section) {
        updated = [
          ...updated.filter(item => item.courseCode !== course.code),
          toScheduleItem(result.section, course)
        ];
        changed = true;
      }
    });

    if (changed) {
      setSchedule(updated);
      setAiAnalysis({
        action: type === ServiceType.EXCESSIVE_BREAKS
          ? '\u062a\u0645 \u062a\u0639\u062f\u064a\u0644 \u0627\u0644\u0634\u0639\u0628 \u0644\u062a\u0642\u0644\u064a\u0644 \u0627\u0644\u0628\u0631\u064a\u0643\u0627\u062a \u0627\u0644\u0637\u0648\u064a\u0644\u0629.'
          : '\u062a\u0645 \u062a\u0639\u062f\u064a\u0644 \u0627\u0644\u0634\u0639\u0628 \u0644\u0625\u0636\u0627\u0641\u0629 \u0628\u0631\u064a\u0643\u0627\u062a \u0628\u0633\u064a\u0637\u0629 \u0628\u064a\u0646 \u0627\u0644\u0645\u062d\u0627\u0636\u0631\u0627\u062a.',
        reason: '\u062a\u0645 \u0627\u062e\u062a\u064a\u0627\u0631 \u0634\u0639\u0628 \u0645\u0641\u062a\u0648\u062d\u0629 \u0644\u0646\u0641\u0633 \u0627\u0644\u0645\u0648\u0627\u062f \u0628\u0646\u0627\u0621\u064b \u0639\u0644\u0649 \u062c\u062f\u0648\u0644\u0643 \u0627\u0644\u062d\u0627\u0644\u064a.',
        dataSource: 'PNU Local Engine',
              top_choices: [],
              reasons: [],
              warnings: [],
              next_steps: []
      });
    } else {
      setAiAnalysis({
        action: '\u0644\u0645 \u0646\u062c\u062f \u062a\u062d\u0633\u064a\u0646 \u0645\u0646\u0627\u0633\u0628 \u0628\u062f\u0648\u0646 \u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0645\u0648\u0627\u062f.',
        reason: '\u0643\u0644 \u0627\u0644\u0634\u0639\u0628 \u0627\u0644\u0645\u0641\u062a\u0648\u062d\u0629 \u0627\u0644\u0645\u062a\u0627\u062d\u0629 \u062a\u0639\u0637\u064a \u0646\u0641\u0633 \u0627\u0644\u062a\u0631\u062a\u064a\u0628 \u0627\u0644\u0632\u0645\u0646\u064a \u062a\u0642\u0631\u064a\u0628\u064b\u0627.',
        dataSource: 'PNU Local Engine',
              top_choices: [],
              reasons: [],
              warnings: [],
              next_steps: []
      });
    }

    setLoadingService(null);
    setServiceStatuses(prev => ({ ...prev, [type]: 'success' }));
    return;
  };

  const filteredCourses = useMemo(() => {
    const subOption = SUBJECT_OPTIONS.find(o => o.label === activeSubjectTab);
    return MOCK_COURSES.filter(c => c.subject === subOption?.code);
  }, [activeSubjectTab]);

  const browsingCourse = useMemo(() => MOCK_COURSES.find(c => c.id === browsingCourseId), [browsingCourseId]);
  const browsingSections = useMemo(() => MOCK_SECTIONS.filter(s => s.courseId === browsingCourseId), [browsingCourseId]);

  // Pending questions (from "ما لقيتِ إجابتك؟")
  const PENDING_QS_KEY = 'pnu_pending_questions_v1';
  const [pendingQuestions, setPendingQuestions] = useState<{ id: string; question: string; addedAt: number; }[]>(() => {
    try {
      const saved = localStorage.getItem(PENDING_QS_KEY);
      return saved ? JSON.parse(saved) as { id: string; question: string; addedAt: number; }[] : [];
    } catch { return []; }
  });
  const [pendingModalOpen, setPendingModalOpen] = useState(false);
  const [pendingQuestionText, setPendingQuestionText] = useState('');
  const [pendingAnswers, setPendingAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    localStorage.setItem(PENDING_QS_KEY, JSON.stringify(pendingQuestions));
  }, [pendingQuestions]);

  const submitPendingQuestion = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!pendingQuestionText.trim()) return;
    const item = { id: `q_${Date.now()}`, question: pendingQuestionText.trim(), addedAt: Date.now() };
    setPendingQuestions(prev => [item, ...prev]);
    setPendingQuestionText('');
    setPendingModalOpen(false);
  };

  const answerPendingQuestion = (id: string, answer: string) => {
    const q = pendingQuestions.find(p => p.id === id);
    if (!q) return;
    // add to faqState under a user-questions category (create if missing)
    setFaqState(prev => {
      const idx = prev.findIndex(c => c.id === 'user-questions');
      const newItem = { id: `user-${Date.now()}`, question: q.question, answer };
      if (idx === -1) {
        return [{ id: 'user-questions', title: 'أسئلة الطالبات', icon: '❓', items: [newItem] }, ...prev];
      }
      const copy = [...prev];
      copy[idx] = { ...copy[idx], items: [newItem, ...copy[idx].items] };
      return copy;
    });
    setPendingQuestions(prev => prev.filter(p => p.id !== id));
  };

  return (
    <div className="min-h-screen pb-20 bg-[#FBFBFF]">
      {/* New Student Modal */}
      {isNewStudentModalOpen && (
        <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 bg-black/70 backdrop-blur-lg text-right" dir="rtl">
          <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden border-t-8 border-pnu-purple">
            <div className="p-10">
              <div className="w-20 h-20 bg-pnu-purple/10 rounded-3xl flex items-center justify-center text-4xl mb-6 mx-auto">🎓</div>
              <h3 className="text-2xl font-black text-gray-900 mb-2 italic text-center">أهلاً بكِ في عائلة نورة!</h3>
              <p className="text-sm text-gray-500 mb-8 font-bold leading-relaxed text-center">أدخلي بياناتك وسنقوم بتوجيه طلبك للإرشاد عبر Outlook الخاص بكِ.</p>

              <form onSubmit={handleNewStudentSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-pnu-purple uppercase">الرقم الجامعي</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: 445008852"
                    className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl text-black font-black outline-none focus:ring-2 focus:ring-pnu-purple text-left transition-all"
                    value={newStudentData.universityId}
                    onChange={(e) => setNewStudentData({ ...newStudentData, universityId: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-pnu-purple uppercase">التخصص</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: ذكاء اصطناعي"
                    className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl text-black font-black outline-none focus:ring-2 focus:ring-pnu-purple transition-all"
                    value={newStudentData.major}
                    onChange={(e) => setNewStudentData({ ...newStudentData, major: e.target.value })}
                  />
                </div>


                <div className="flex gap-4 pt-4">
                  <button type="submit" className="flex-1 bg-pnu-purple text-white py-4 rounded-2xl font-black text-sm shadow-lg hover:brightness-110 transition-all flex items-center justify-center gap-2">
                    <span>تفعيل الإرشاد</span>
                    <span className="text-lg">✉️</span>
                  </button>
                  <button type="button" onClick={() => setIsNewStudentModalOpen(false)} className="flex-1 bg-gray-50 text-gray-400 py-4 rounded-2xl font-black text-sm">إلغاء</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Book Exchange modal / chooser */}
      {isBookModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" dir="rtl">
          <div className="bg-white w-full max-w-xl rounded-[2rem] shadow-2xl overflow-hidden border-t-8 border-pnu-purple p-6">
            {!bookModalMode && (
              <div className="text-right space-y-6">
                <h3 className="text-2xl font-black">📚 تبادل الكتب</h3>
                <p className="text-sm text-gray-600">اختاري إما تنشري إعلانًا لكتابك أو تبحثي في الإعلانات الحالية بحسب بياناتك.</p>
                <div className="flex gap-3">
                  <button onClick={() => setBookModalMode('post')} className="flex-1 bg-pnu-purple text-white py-3 rounded-2xl font-black">أعطي كتابي</button>
                  <button onClick={() => setBookModalMode('browse')} className="flex-1 bg-gray-50 border border-gray-100 py-3 rounded-2xl font-black">أعرض الكتب المتاحة</button>
                </div>
                <div className="flex justify-end">
                  <button onClick={() => setIsBookModalOpen(false)} className="text-[11px] text-gray-500">إغلاق</button>
                </div>
              </div>
            )}

            {bookModalMode === 'post' && (
              <div className="text-right space-y-4">
                <h4 className="text-lg font-black">نشر إعلان كتاب</h4>
                <form onSubmit={(e) => { addBook(e); setIsBookModalOpen(false); setBookModalMode(null); }} className="space-y-3">
                  <div className="flex items-center gap-3">
                    <label className="w-20 h-20 bg-gray-50 border border-gray-100 rounded-2xl flex items-center justify-center overflow-hidden">
                      {bookImageData ? <img src={bookImageData} alt="cover" className="w-full h-full object-cover" /> : <span className="text-gray-300">صورة</span>}
                    </label>
                    <div className="flex-1 space-y-2">
                      <input type="text" placeholder="اسم الكتاب" className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-black font-black outline-none" value={bookTitle} onChange={(e) => setBookTitle(e.target.value)} />
                      <input type="text" placeholder="وسيلة التواصل (واتس/إيميل/رقم)" className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-black font-black outline-none" value={bookContact} onChange={(e) => setBookContact(e.target.value)} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <input id="modalBookImage" type="file" accept="image/*" className="hidden" onChange={(e) => handleImageChange(e.target.files?.[0])} />
                    <label htmlFor="modalBookImage" className="px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm font-black cursor-pointer">اختيار صورة</label>
                    <div className="flex-1" />
                    <div className="flex-1 flex gap-3">
                      <button type="submit" className="flex-1 bg-pnu-purple text-white py-3 rounded-2xl font-black">نشر</button>
                      <button type="button" onClick={() => { setBookModalMode(null); setIsBookModalOpen(false); }} className="flex-1 bg-red-50 text-red-500 py-3 rounded-2xl font-black">إلغاء</button>
                    </div>
                  </div>
                </form>
              </div>
            )}

            {bookModalMode === 'browse' && (
              <div className="text-right space-y-4">
                <h4 className="text-lg font-black">عرض الكتب المتاحة</h4>
                <div className="space-y-3">
                  <input type="text" placeholder="ابحث بالعنوان أو وسيلة التواصل" className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-black font-black outline-none" onChange={(e) => setGeneralQuery(e.target.value)} />
                  <div className="max-h-64 overflow-auto space-y-3">
                    {books.filter(b => {
                      const q = generalQuery.trim().toLowerCase();
                      if (!q) return true;
                      return b.title.toLowerCase().includes(q) || b.contact.toLowerCase().includes(q);
                    }).map(b => (
                      <div key={b.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl border border-gray-100">
                        <div className="w-16 h-16 bg-white rounded-lg overflow-hidden flex-shrink-0">{b.imageDataUrl ? <img src={b.imageDataUrl} className="w-full h-full object-cover" alt={b.title} /> : <div className="w-full h-full flex items-center justify-center text-gray-300">📘</div>}</div>
                        <div className="flex-1">
                          <div className="text-sm font-black text-gray-900">{b.title}</div>
                          <div className="text-[11px] text-gray-500 mt-1">وسيلة تواصل: <span className="font-bold text-gray-800">{b.contact}</span></div>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                          <button onClick={() => navigator.clipboard?.writeText(b.contact)} className="text-[11px] bg-pnu-purple/5 text-pnu-purple px-3 py-2 rounded-full font-black">نسخ</button>
                        </div>
                      </div>
                    ))}
                    {books.length === 0 && <div className="text-sm text-gray-400 italic">لا توجد إعلانات لعرضها.</div>}
                  </div>
                  <div className="flex justify-end">
                    <button onClick={() => { setBookModalMode(null); setIsBookModalOpen(false); }} className="text-[11px] text-gray-500">إغلاق</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pending question modal */}
      {pendingModalOpen && (
        <div className="fixed inset-0 z-[115] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" dir="rtl">
          <div className="bg-white w-full max-w-lg rounded-[2rem] shadow-2xl overflow-hidden p-6 border-t-8 border-pnu-purple">
            <h3 className="text-2xl font-black mb-4">ما لم تجدي الإجابة؟ أرسلي سؤالك</h3>
            <form onSubmit={submitPendingQuestion} className="space-y-4">
              <textarea required value={pendingQuestionText} onChange={(e) => setPendingQuestionText(e.target.value)} placeholder="اكتبي سؤالك هنا..." className="w-full p-4 border border-gray-100 rounded-2xl text-right" />
              <div className="flex gap-3">
                <button type="submit" className="flex-1 bg-pnu-purple text-white py-3 rounded-2xl font-black">أرسل السؤال</button>
                <button type="button" onClick={() => setPendingModalOpen(false)} className="flex-1 bg-gray-50 text-gray-500 py-3 rounded-2xl font-black">إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Closed Sections Modal */}
      {isFullSectionSolverOpen && (
        <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 bg-black/70 backdrop-blur-lg text-right" dir="rtl">
          <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden border-t-8 border-pnu-purple">
            <div className="p-10">
              <h3 className="text-2xl font-black text-gray-900 mb-2 italic">حل الشعب المغلقة</h3>
              <p className="text-sm text-gray-500 mb-8 font-bold leading-relaxed">اختاري المادة التي تظهر لكِ كمغلقة، وسأبحث عن شُعب مفتوحة بديلة.</p>
              <div className="space-y-4">
                <select className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl text-black font-black outline-none appearance-none cursor-pointer" value={closedCourseId} onChange={(e) => setClosedCourseId(e.target.value)}>
                  <option value="">— اختاري المادة المغلقة —</option>
                  {MOCK_COURSES.map(c => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
                </select>
                <div className="flex gap-4 pt-4">
                  <button onClick={handleFullSectionResolve} className="flex-1 bg-pnu-purple text-white py-4 rounded-2xl font-black text-sm shadow-lg hover:brightness-110 transition-all">تحليل المقاعد</button>
                  <button onClick={() => setIsFullSectionSolverOpen(false)} className="flex-1 bg-gray-50 text-gray-400 py-4 rounded-2xl font-black text-sm">إلغاء</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Break Optimizer Modal — BACK_TO_BACK */}
      {isBreakOptimizerOpen && (
        <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 bg-black/70 backdrop-blur-lg text-right" dir="rtl">
          <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden border-t-8 border-pnu-gold">
            <div className="p-10 text-center">
              <div className="text-5xl mb-4">⚡</div>
              <h3 className="text-2xl font-black text-gray-900 mb-4">تقليل المحاضرات المتراصة</h3>
              <p className="text-sm text-gray-500 mb-8 font-bold leading-relaxed">
                سأحاول إيجاد شعب بفترات راحة مناسبة بين المحاضرات.
              </p>
              <div className="flex gap-4 justify-center">
                <button
                  onClick={() => {
                    setIsBreakOptimizerOpen(false);
                    runService(ServiceType.EXCESSIVE_BREAKS);
                  }}
                  className="flex-1 bg-pnu-purple text-white py-4 rounded-2xl font-black text-sm shadow-lg hover:brightness-110 transition-all"
                >
                  ابحث عن بريك
                </button>
                <button onClick={() => setIsBreakOptimizerOpen(false)} className="flex-1 bg-gray-50 text-gray-400 py-4 rounded-2xl font-black text-sm">إلغاء</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conflict Modal */}
      {isConflictSolverOpen && (
        <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 bg-black/70 backdrop-blur-lg text-right" dir="rtl">
          <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden border-t-8 border-orange-400">
            <div className="p-10">
              <h3 className="text-2xl font-black text-gray-900 mb-2 italic">حل تعارضات الجدول</h3>
              <p className="text-sm text-gray-500 mb-8 font-bold leading-relaxed">اختاري المادة التي ترغبين بإضافتها.</p>
              <div className="space-y-4">
                <select className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl text-black font-black outline-none appearance-none cursor-pointer" value={targetCourseId} onChange={(e) => setTargetCourseId(e.target.value)}>
                  <option value="">— اختاري المادة الجديدة —</option>
                  {MOCK_COURSES.map(c => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
                </select>
                <div className="flex gap-4 pt-4">
                  <button onClick={handleConflictResolve} className="flex-1 bg-gray-900 text-white py-4 rounded-2xl font-black text-sm shadow-lg hover:bg-black transition-colors">ابحث عن حل</button>
                  <button onClick={() => setIsConflictSolverOpen(false)} className="flex-1 bg-gray-50 text-gray-400 py-4 rounded-2xl font-black text-sm">إلغاء</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reduce Long Breaks Modal */}
      {isReduceBreakModalOpen && (
        <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 bg-black/70 backdrop-blur-lg text-right" dir="rtl">
          <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden border-t-8 border-pnu-gold">
            <div className="p-10 text-center">

              <div className="text-5xl mb-4">⏳</div>

              <h3 className="text-2xl font-black text-gray-900 mb-4">
                بريكك طويل بزيادة؟
              </h3>

              <p className="text-sm text-gray-500 mb-8 font-bold leading-relaxed">
                بنحاول نقرب محاضراتك من بعض عشان نختصر وقت الانتظار.
              </p>

              <div className="flex gap-4 justify-center">

                <button
                  onClick={() => {

                    // ✅ فحص الجدول الفاضي
                    if (schedule.length === 0) {
                      setIsReduceBreakModalOpen(false);
                      setAiAnalysis({
                        action: 'جدولك فارغ حالياً.',
                        reason: 'أضيفي مواد أولاً عشان أقدر أحلل البريكات.',
                        dataSource: 'PNU Smart Optimizer',
                              top_choices: [],
                              reasons: [],
                              warnings: [],
                              next_steps: []
                      });
                      return;
                    }

                    // ✅ فحص عدد المواد
                    if (schedule.length < 2) {
                      setIsReduceBreakModalOpen(false);
                      setAiAnalysis({
                        action: 'ما فيه مواد كافية للتحليل.',
                        reason: 'لازم يكون عندك أكثر من محاضرة عشان نحسب البريكات.',
                        dataSource: 'PNU Smart Optimizer',
                              top_choices: [],
                              reasons: [],
                              warnings: [],
                              next_steps: []
                      });
                      return;
                    }

                    setLoadingService(ServiceType.EXCESSIVE_BREAKS);

                    const currentGap = computeTotalGapMinutes(schedule);

                    let suggestions: { schedule: ScheduleItem[]; score: number }[] = [];

                    MOCK_COURSES.forEach(course => {
                      if (!schedule.some(item => item.courseCode === course.code)) return;

                      const sections = MOCK_SECTIONS.filter(s => s.courseId === course.id);

                      sections.forEach(section => {
                        if (section.availableSeats <= 0) return;

                        const testSchedule = [
                          ...schedule.filter(item => item.courseCode !== course.code),
                          toScheduleItem(section, course)
                        ];

                        if (!hasTimeConflict(testSchedule)) {
                          const score = computeTotalGapMinutes(testSchedule);
                          suggestions.push({ schedule: testSchedule, score });
                        }
                      });
                    });

                    suggestions.sort((a, b) => a.score - b.score);

                    const topThree = suggestions
                      .filter(s => s.score < currentGap)
                      .slice(0, 3);

                    if (topThree.length > 0) {
                      setBreakSuggestions(topThree);
                      setIsSuggestionModalOpen(true);
                      setIsReduceBreakModalOpen(false);

                      setAiAnalysis({
                        action: 'وجدنا 3 اقتراحات لتحسين يومك ✨',
                        reason: 'اختاري الجدول الأنسب لك.',
                        dataSource: 'PNU Smart Optimizer',
                              top_choices: [],
                              reasons: [],
                              warnings: [],
                              next_steps: []
                      });
                    } else {
                      setIsReduceBreakModalOpen(false);
                      setAiAnalysis({
                        action: 'جدولك بالفعل قريب من المثالي 👌',
                        reason: 'ما وجدنا توزيع يقلل وقت الفراغ أكثر.',
                        dataSource: 'PNU Smart Optimizer',
                              top_choices: [],
                              reasons: [],
                              warnings: [],
                              next_steps: []
                      });
                    }

                    setLoadingService(null);
                  }}
                  className="bg-pnu-gold text-white px-8 py-4 rounded-2xl font-black text-sm shadow-lg hover:brightness-110 transition-all"
                >
                  تشغيل المراجعة
                </button>

                <button
                  onClick={() => setIsReduceBreakModalOpen(false)}
                  className="bg-gray-100 text-gray-500 px-8 py-4 rounded-2xl font-black text-sm"
                >
                  إلغاء
                </button>

              </div>

            </div>
          </div>
        </div>
      )}

      {isSuggestionModalOpen && breakSuggestions && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-lg">
          <div className="bg-white w-full max-w-4xl rounded-3xl p-8 text-right">

            <h3 className="text-2xl font-black mb-6">
              اختاري الجدول الأفضل لك ✨
            </h3>

            <div className="space-y-6 max-h-[60vh] overflow-y-auto">

              {breakSuggestions.map((option, index) => (
                <div
                  key={index}
                  className="border rounded-2xl p-4 hover:shadow-lg transition"
                >
                  <div className="mb-2 font-bold text-sm">
                    مدة الفراغ الكلية: {option.score} دقيقة
                  </div>

                  <button
                    onClick={() => {
                      setSchedule(option.schedule); // استبدال كامل للجدول
                      setIsSuggestionModalOpen(false);

                      setAiAnalysis({
                        action: 'تم تحديث جدولك بنجاح ✨',
                        reason: `تم تقليل وقت الفراغ إلى ${option.score} دقيقة.`,
                        dataSource: 'PNU Smart Optimizer',
                              top_choices: [],
                              reasons: [],
                              warnings: [],
                              next_steps: []
                      });
                    }}
                    className="bg-pnu-purple text-white px-6 py-2 rounded-xl"
                  >
                    اختيار هذا الجدول
                  </button>
                </div>
              ))}

            </div>

            <button
              onClick={() => setIsSuggestionModalOpen(false)}
              className="mt-6 text-gray-500"
            >
              إغلاق
            </button>

          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {isTransferFormOpen && (
        <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 bg-black/70 backdrop-blur-lg text-right" dir="rtl">
          <div className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden border-t-8 border-pnu-gold">
            <div className="p-10">
              <h3 className="text-2xl font-black text-gray-900 mb-2 italic">معادلة المواد للمحولات</h3>
              <form onSubmit={handleTransferSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-pnu-purple uppercase">التخصص الحالي</label>
                  <input type="text" required placeholder="مثال: ذكاء اصطناعي" className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl text-black font-black outline-none" value={transferData.major} onChange={(e) => setTransferData({ ...transferData, major: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-pnu-purple uppercase italic">المواد المعادلـة</label>

                  {/* تبويبات مستقلة — لا علاقة لها بقسم "تصفح المواد" */}
                  <div className="flex gap-1.5 flex-wrap mb-2">
                    {SUBJECT_OPTIONS.map(sub => (
                      <button
                        key={sub.code}
                        type="button"
                        onClick={() => setTransferSubjectTab(sub.label)}
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-black transition-all ${
                          transferSubjectTab === sub.label
                            ? 'bg-pnu-purple text-white shadow'
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>

                  {/* قائمة المواد — مشتقة من نفس MOCK_COURSES لكن بـ state مستقل */}
                  <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto p-3 bg-gray-50 rounded-2xl border border-gray-100">
                    {MOCK_COURSES
                      .filter(c => {
                        const sub = SUBJECT_OPTIONS.find(o => o.label === transferSubjectTab);
                        return c.subject === sub?.code && c.code && c.name;
                      })
                      .map(course => (
                        <label key={course.id} className="flex items-center gap-2.5 p-2 hover:bg-white rounded-xl cursor-pointer transition-all">
                          <input
                            type="checkbox"
                            className="w-4 h-4 accent-pnu-purple shrink-0"
                            checked={transferData.completedCourseIds.includes(course.id)}
                            onChange={(e) => {
                              const ids = e.target.checked
                                ? [...transferData.completedCourseIds, course.id]
                                : transferData.completedCourseIds.filter(id => id !== course.id);
                              setTransferData({ ...transferData, completedCourseIds: ids });
                            }}
                          />
                          <span className="text-[10px] font-black text-pnu-purple shrink-0">{course.code}</span>
                          <span className="text-[10px] font-bold text-gray-600 leading-tight">{course.name}</span>
                        </label>
                      ))
                    }
                  </div>

                  {/* عداد المواد المختارة */}
                  {transferData.completedCourseIds.length > 0 && (
                    <p className="text-[10px] font-black text-pnu-purple text-left">
                      ✅ {transferData.completedCourseIds.length} مادة مختارة
                    </p>
                  )}
                </div>
                <div className="flex gap-4 pt-4">
                  <button type="submit" className="flex-1 bg-pnu-purple text-white py-4 rounded-2xl font-black text-sm shadow-lg hover:brightness-110 transition-all">توليد جدول ذكي</button>
                  <button type="button" onClick={() => { setIsTransferFormOpen(false); setTransferSubjectTab(SUBJECT_OPTIONS[0].label); }} className="flex-1 bg-gray-50 text-gray-400 py-4 rounded-2xl font-black text-sm">إلغاء</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── Conflict Resolution Modal ───────────────────────────────── */}
      {conflictModal && (() => {
        const freeSlots = computeFreeSlots(schedule);
        return (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/70 backdrop-blur-lg" dir="rtl">
            <div className="bg-white w-full max-w-xl rounded-[3rem] shadow-2xl overflow-hidden border-t-8 border-orange-400 max-h-[90vh] flex flex-col">
              <div className="p-8 overflow-y-auto flex-1">

                {/* Header */}
                <div className="flex items-start gap-4 mb-5">
                  <div className="w-14 h-14 bg-orange-50 rounded-2xl flex items-center justify-center text-3xl shrink-0">⚠️</div>
                  <div>
                    <h3 className="text-xl font-black text-gray-900">تعارض في الجدول</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      الشعبة <span className="font-black text-pnu-purple">CRN: {conflictModal.section.crn}</span> لمادة
                      <span className="font-black text-gray-800"> {conflictModal.course.name}</span> تتعارض مع جدولك الحالي.
                    </p>
                  </div>
                </div>

                {/* Alternative sections */}
                {conflictModal.alternatives.length > 0 ? (
                  <div className="mb-5">
                    <p className="text-[10px] font-black text-gray-400 uppercase mb-3">
                      ✅ شعب بديلة بدون تعارض
                    </p>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {conflictModal.alternatives.map(({ section: alt, gapScore }) => (
                        <button key={alt.id}
                          onClick={() => { doAddSection(alt, conflictModal.course); setConflictModal(null); }}
                          className="w-full p-3 bg-gray-50 hover:bg-pnu-purple/5 border-2 border-gray-100 hover:border-pnu-purple rounded-2xl text-right transition-all group"
                        >
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-sm font-black text-gray-900 group-hover:text-pnu-purple">CRN: {alt.crn}</span>
                            <span className="text-[10px] bg-green-50 text-green-600 font-black px-2 py-0.5 rounded-full">{alt.availableSeats} شاغر</span>
                          </div>
                          <div className="text-xs text-gray-400 mb-1.5">د/ {alt.instructor}</div>
                          <div className="flex flex-wrap gap-1">
                            {alt.meetings.map((m, i) => (
                              <span key={i} className="text-[10px] bg-white border border-gray-200 rounded-lg px-2 py-0.5 font-bold text-gray-600">
                                {m.days.join('+')} {m.startTime}–{m.endTime}
                              </span>
                            ))}
                          </div>
                          <div className="text-[10px] text-gray-400 mt-1.5">⏱ فراغ كلي: {gapScore} دقيقة</div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mb-5 p-4 bg-yellow-50 rounded-2xl border border-yellow-100 text-sm text-yellow-700 font-bold">
                    ❌ لا توجد شعب بديلة مفتوحة بدون تعارض حالياً.
                  </div>
                )}

                {/* Free slots preview */}
                <div className="mb-5">
                  <p className="text-[10px] font-black text-gray-400 uppercase mb-2">
                    📅 أوقاتك الفارغة (ستُرسل للإدارة)
                  </p>
                  {freeSlots.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 p-3 bg-blue-50 rounded-2xl border border-blue-100">
                      {freeSlots.map((s, i) => (
                        <span key={i} className="text-[10px] font-black bg-white border border-blue-200 text-blue-700 px-2 py-1 rounded-xl">
                          {s.dayAr} {s.start}–{s.end}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 italic">لا توجد فجوات كافية في الجدول الحالي</p>
                  )}
                </div>

                {/* Action buttons */}
                <div className="space-y-2">
                  {/* Request new section by email */}
                  <button
                    onClick={() => {
                      sendConflictEmail(conflictModal.course.name, conflictModal.section.crn);
                      setConflictModal(null);
                    }}
                    className="w-full bg-pnu-purple text-white py-3.5 rounded-2xl font-black text-sm hover:brightness-110 transition-all flex items-center justify-center gap-2"
                  >
                    <span>✉️</span>
                    <span>أرسلي طلب فتح شعبة جديدة بأوقاتك الفارغة</span>
                  </button>

                  <div className="flex gap-2">
                    {/* Force-add with conflict */}
                    <button
                      onClick={() => { doAddSection(conflictModal.section, conflictModal.course); setConflictModal(null); }}
                      className="flex-1 bg-orange-50 text-orange-500 border border-orange-200 py-3 rounded-2xl font-black text-xs hover:bg-orange-500 hover:text-white transition-all"
                    >
                      أضف بالتعارض
                    </button>
                    <button
                      onClick={() => setConflictModal(null)}
                      className="flex-1 bg-gray-50 text-gray-400 py-3 rounded-2xl font-black text-xs hover:bg-gray-100 transition-all"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>

              </div>
            </div>
          </div>
        );
      })()}

      {/* Catalog Modal */}
      {isCatalogOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md text-right" dir="rtl">
          <div className="bg-white w-full max-w-6xl rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">

            {/* Header */}
            <div className="bg-pnu-purple p-6 text-white flex justify-between items-center shrink-0 border-b-4 border-pnu-gold">
              <div>
                <h3 className="text-2xl font-black italic">كتالوج المواد الأكاديمية</h3>
                <p className="text-xs opacity-70 mt-1">اضغطي على المادة لإضافتها مباشرة، أو اضغطي "شعب" لاختيار شعبة معينة</p>
              </div>
              <button onClick={() => { setIsCatalogOpen(false); setBrowsingCourseId(null); }} className="text-2xl font-black hover:opacity-70 transition-opacity">✕</button>
            </div>

            {/* Tabs */}
            <div className="p-3 bg-gray-50 flex gap-2 overflow-x-auto border-b border-gray-100 shrink-0">
              {SUBJECT_OPTIONS.map((sub) => (
                <button key={sub.code} onClick={() => { setActiveSubjectTab(sub.label); setBrowsingCourseId(null); }}
                  className={`px-6 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 ${activeSubjectTab === sub.label ? 'bg-pnu-purple text-white shadow-lg' : 'bg-white text-gray-400 border border-gray-100 hover:border-pnu-purple'}`}>
                  {sub.label}
                </button>
              ))}
            </div>

            {/* Two-panel layout */}
            <div className="flex flex-1 overflow-hidden">

              {/* Left: course list */}
              <div className={`flex flex-col overflow-y-auto bg-gray-50/30 transition-all duration-300 ${browsingCourseId ? 'w-2/5 border-l border-gray-100' : 'w-full'}`}>
                <div className="p-4 space-y-3">
                  {filteredCourses.map(course => {
                    const inSchedule = schedule.some(s => s.courseCode === course.code);
                    const isSelected = browsingCourseId === course.id;
                    const openSecs = MOCK_SECTIONS.filter(s => s.courseId === course.id && s.availableSeats > 0);
                    const bestSection = openSecs[0];

                    return (
                      <div key={course.id}
                        className={`bg-white rounded-2xl border-2 p-4 transition-all shadow-sm
                          ${isSelected ? 'border-pnu-purple shadow-lg' : 'border-gray-100 hover:border-pnu-purple/40'}`}>
                        <div className="flex items-center gap-3">
                          {/* Badge */}
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-sm font-black shrink-0
                            ${inSchedule ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-500'}`}>
                            {inSchedule ? '✓' : course.subjectLabel}
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="text-[9px] font-black text-pnu-gold uppercase tracking-widest">{course.code}</div>
                            <div className="text-sm font-black text-gray-900 leading-tight">{course.name}</div>
                            {/* Show added section number if in schedule */}
                            {inSchedule && (() => {
                              const addedItem = schedule.find(s => s.courseCode === course.code);
                              return addedItem
                                ? <div className="text-[9px] font-black text-green-600 mt-0.5">✓ {formatSectionLabel({ sectionNumber: addedItem.sectionNumber, crn: addedItem.crn })}</div>
                                : null;
                            })()}
                            <div className="text-[10px] text-gray-400 mt-0.5">{openSecs.length} شعبة مفتوحة</div>
                            {/* Show urgency for most-at-risk open section */}
                            {openSecs.length > 0 && (() => {
                              const topRisk = openSecs
                                .map(s => ({ s, p: predictFillProba(s.availableSeats, s.totalSeats) }))
                                .sort((a, b) => b.p - a.p)[0];
                              if (topRisk.p >= 0.40) {
                                const r = fillRiskLabel(topRisk.p);
                                return <div className={`text-[9px] font-black mt-0.5 ${r.color}`}>{r.label}</div>;
                              }
                              return null;
                            })()}
                          </div>

                          {/* Actions */}
                          <div className="flex flex-col gap-1.5 shrink-0">
                            {/* Quick-add: add best available section instantly */}
                            {!inSchedule && bestSection ? (
                              <button
                                onClick={() => {
                                  addSectionManually(bestSection, course);
                                  setIsCatalogOpen(false);
                                  setBrowsingCourseId(null);
                                }}
                                className="px-3 py-1.5 rounded-xl text-[10px] font-black bg-pnu-purple text-white hover:brightness-110 transition-all shadow-sm whitespace-nowrap"
                              >
                                + أضف للجدول
                              </button>
                            ) : inSchedule ? (
                              <span className="px-3 py-1.5 rounded-xl text-[10px] font-black bg-green-50 text-green-600 whitespace-nowrap">✓ مضافة</span>
                            ) : (
                              <span className="px-3 py-1.5 rounded-xl text-[10px] font-black bg-red-50 text-red-400 whitespace-nowrap">مغلقة</span>
                            )}

                            {/* View sections */}
                            <button
                              onClick={() => setBrowsingCourseId(isSelected ? null : course.id)}
                              className={`px-3 py-1.5 rounded-xl text-[10px] font-black transition-all whitespace-nowrap
                                ${isSelected
                                  ? 'bg-pnu-purple/10 text-pnu-purple border border-pnu-purple/30'
                                  : 'bg-white border border-gray-200 text-gray-500 hover:border-pnu-gold hover:text-pnu-gold'}`}
                            >
                              {isSelected ? '← أغلق' : 'الشعب ▶'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: sections drawer */}
              {browsingCourseId && browsingCourse && (
                <div className="flex-1 overflow-y-auto bg-white">
                  {/* Drawer header */}
                  <div className="sticky top-0 bg-white border-b border-gray-100 p-4 flex items-center justify-between z-10">
                    <div>
                      <div className="text-[9px] font-black text-pnu-gold uppercase">{browsingCourse.code}</div>
                      <div className="text-base font-black text-gray-900">{browsingCourse.name}</div>
                    </div>
                    <button onClick={() => setBrowsingCourseId(null)} className="text-gray-400 hover:text-gray-700 font-black text-lg">✕</button>
                  </div>

                  {/* ── High-Demand Inference Panel ── */}
                  {(() => {
                    const demand = computeCourseDemand(browsingCourseId);
                    if (demand.length === 0) return null;
                    const highest = demand[0];
                    const lowest  = demand[demand.length - 1];
                    return (
                      <div className="mx-4 mt-3 mb-1 rounded-2xl border border-purple-100 bg-purple-50 p-3">
                        <p className="text-[9px] font-black text-pnu-purple uppercase mb-2 tracking-widest">
                          📊 تحليل الطلب على الأوقات
                        </p>
                        <div className="space-y-2">
                          {demand.map((d, i) => (
                            <div key={d.slot} className="flex items-center gap-2">
                              {/* Bar */}
                              <div className="flex-1">
                                <div className="flex justify-between items-center mb-0.5">
                                  <span className="text-[10px] font-black text-gray-700">
                                    {d.dayAr} · {d.startTime}–{d.endTime}
                                  </span>
                                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                                    d.demandRatio >= 0.85 ? 'bg-red-100 text-red-600' :
                                    d.demandRatio >= 0.60 ? 'bg-yellow-100 text-yellow-700' :
                                    'bg-green-100 text-green-700'
                                  }`}>
                                    {Math.round(d.demandRatio * 100)}%
                                  </span>
                                </div>
                                <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      d.demandRatio >= 0.85 ? 'bg-red-500' :
                                      d.demandRatio >= 0.60 ? 'bg-yellow-500' :
                                      'bg-green-500'
                                    }`}
                                    style={{ width: `${Math.round(d.demandRatio * 100)}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        {/* Summary */}
                        <div className="mt-2.5 pt-2 border-t border-purple-100 flex gap-3 text-[9px] font-black">
                          <span className="text-red-600">🔴 أعلى طلب: {highest.dayAr} {highest.startTime}–{highest.endTime}</span>
                          <span className="text-green-600">🟢 أقل طلب: {lowest.dayAr} {lowest.startTime}–{lowest.endTime}</span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* ── Collective Free-Slot Panel ── */}
                  {(() => {
                    const collective = getCollectiveDemand(browsingCourseId);
                    if (collective.length === 0) return null;
                    const top = collective[0];
                    return (
                      <div className="mx-4 mb-3 rounded-2xl border border-blue-100 bg-blue-50 p-3">
                        <p className="text-[9px] font-black text-blue-700 uppercase mb-2 tracking-widest">
                          👥 أوقات فارغة مشتركة بين الطالبات
                        </p>
                        <div className="space-y-2">
                          {collective.map((slot, i) => (
                            <div key={i} className="bg-white rounded-xl border border-blue-100 p-2.5 flex items-center justify-between gap-2">
                              <div>
                                <div className="text-[10px] font-black text-gray-800">
                                  {slot.dayAr} · {slot.start}–{slot.end}
                                </div>
                                <div className="text-[9px] text-blue-600 font-bold mt-0.5">
                                  {slot.count} {slot.count === 1 ? 'طالبة' : 'طالبات'} فاضيات هذا الوقت
                                </div>
                              </div>
                              <div className={`text-[9px] font-black px-2 py-1 rounded-full ${
                                slot.count >= 5 ? 'bg-blue-600 text-white' :
                                slot.count >= 3 ? 'bg-blue-100 text-blue-700' :
                                'bg-gray-100 text-gray-500'
                              }`}>
                                {slot.count >= 5 ? '🔥 ' : ''}{slot.count} طالبة
                              </div>
                            </div>
                          ))}
                        </div>
                        {/* Send collective request button */}
                        <button
                          onClick={() => sendCollectiveEmail(browsingCourse.code, browsingCourse.name, top)}
                          className="mt-2.5 w-full bg-blue-600 text-white py-2.5 rounded-xl text-[11px] font-black hover:bg-blue-700 transition-all flex items-center justify-center gap-1.5"
                        >
                          <span>✉️</span>
                          <span>أرسلي طلب جماعي لفتح شعبة ({top.dayAr} {top.start}–{top.end})</span>
                        </button>
                      </div>
                    );
                  })()}

                  {/* ── Collective Free Slots Panel ── */}
                  {(() => {
                    const shared = computeCollectiveFreeSlots(browsingCourseId);
                    if (shared.length === 0) return null;
                    return (
                      <div className="mx-4 mb-3 rounded-2xl border border-blue-100 bg-blue-50 p-3">
                        <p className="text-[9px] font-black text-blue-700 uppercase mb-1.5 tracking-widest">
                          👥 أوقات فارغة مشتركة بين الطالبات
                        </p>
                        <p className="text-[9px] text-blue-500 mb-2">
                          بناءً على جداول {shared[0]?.totalStudents} طالبات — مقترحة لفتح شعبة جديدة
                        </p>
                        <div className="space-y-1.5">
                          {shared.map((s, i) => (
                            <div key={i} className="flex items-center justify-between bg-white rounded-xl px-3 py-1.5 border border-blue-100">
                              <span className="text-[10px] font-black text-gray-800">
                                {s.dayAr} · {s.start}–{s.end}
                              </span>
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-16 bg-blue-100 rounded-full overflow-hidden">
                                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${s.percentage}%` }} />
                                </div>
                                <span className="text-[9px] font-black text-blue-600">{s.percentage}% فارغة</span>
                              </div>
                            </div>
                          ))}
                        </div>
                        {/* Email suggestion button */}
                        <button
                          onClick={() => {
                            const course = browsingCourse!;
                            const slotsText = shared
                              .map(s => `  • ${s.dayAr}: ${s.start}–${s.end} (${s.studentsCount} من ${s.totalStudents} طالبات فارغات)`)
                              .join('\n');
                            const subject = encodeURIComponent(`اقتراح فتح شعبة جديدة – ${course.name}`);
                            const body = encodeURIComponent(
`السلام عليكم،

بناءً على تحليل جداول ${shared[0]?.totalStudents} طالبات، تبيّن وجود أوقات فارغة مشتركة يمكن استثمارها لفتح شعبة جديدة في مادة "${course.name}" (${course.code}).

الأوقات المقترحة (مرتبة حسب نسبة الطالبات الفارغة):

${slotsText}

نأمل النظر في فتح شعبة جديدة في أحد هذه الأوقات.

مقدم بواسطة: نظام المستشار الأكاديمي الذكي – PNU`
                            );
                            window.location.href = `mailto:445008852@pnu.edu.sa?subject=${subject}&body=${body}`;
                          }}
                          className="mt-2 w-full py-2 bg-blue-600 text-white rounded-xl text-[10px] font-black hover:bg-blue-700 transition-all"
                        >
                          ✉️ اقترحي فتح شعبة في هذه الأوقات للإدارة
                        </button>
                      </div>
                    );
                  })()}

                  {/* Section cards */}
                  <div className="p-4 grid grid-cols-1 gap-3">
                    {browsingSections.length === 0 && (
                      <div className="text-center py-12 text-gray-300 font-black">لا توجد شعب لهذه المادة</div>
                    )}
                    {browsingSections.map(section => {
                      const added = schedule.some(s => s.crn === section.crn);
                      const full  = section.availableSeats === 0;
                      return (
                        <div key={section.id}
                          className={`rounded-2xl border-2 p-4 transition-all
                            ${added ? 'border-green-400 bg-green-50' : full ? 'border-gray-100 opacity-60' : 'border-gray-100 hover:border-pnu-purple hover:shadow-md cursor-pointer'}`}
                          onClick={() => !full && !added && addSectionManually(section, browsingCourse)}
                        >
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <div className="text-sm font-black text-pnu-purple">
                                {formatSectionLabel(section)}
                              </div>
                              <div className="text-[10px] font-bold text-gray-400 mt-0.5">CRN: {section.crn}</div>
                              <div className="text-xs font-black text-gray-700 mt-0.5">د/ {section.instructor}</div>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <div className={`text-[9px] font-black px-2 py-0.5 rounded-full ${full ? 'bg-red-50 text-red-500' : 'bg-green-50 text-green-600'}`}>
                                {full ? 'مغلقة' : `${section.availableSeats} شاغر`}
                              </div>
                              {/* ML Fill Predictor Badge */}
                              {!full && (() => {
                                const prob = predictFillProba(section.availableSeats, section.totalSeats);
                                const risk = fillRiskLabel(prob);
                                return (
                                  <div className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${risk.bg} ${risk.color}`}>
                                    {risk.label} · {Math.round(prob * 100)}%
                                  </div>
                                );
                              })()}
                              {added && <div className="text-[9px] font-black text-green-600 bg-green-100 px-2 py-0.5 rounded-full">✓ مضافة</div>}
                            </div>
                          </div>

                          {/* Meetings */}
                          <div className="space-y-1.5">
                            {section.meetings.map((m, i) => (
                              <div key={i} className="flex justify-between text-[10px] font-bold text-gray-500 bg-gray-50 px-3 py-1.5 rounded-xl">
                                <span>📅 {m.days.join(', ')}</span>
                                <span>⏰ {m.startTime} – {m.endTime}</span>
                              </div>
                            ))}
                          </div>

                          {/* Add button */}
                          {!full && !added && (
                            <button
                              onClick={(e) => { e.stopPropagation(); addSectionManually(section, browsingCourse); }}
                              className="mt-3 w-full py-2 bg-pnu-purple text-white rounded-xl text-[11px] font-black hover:brightness-110 transition-all"
                            >
                              + أضف هذه الشعبة للجدول
                            </button>
                          )}
                          {added && (
                            <button
                              onClick={(e) => { e.stopPropagation(); removeCourse(section.crn); }}
                              className="mt-3 w-full py-2 bg-red-50 text-red-400 rounded-xl text-[11px] font-black hover:bg-red-500 hover:text-white transition-all"
                            >
                              إزالة من الجدول
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-100 bg-white flex items-center justify-between shrink-0">
              <span className="text-xs text-gray-400 font-bold">{schedule.length} مواد مسجلة في جدولك</span>
              <button onClick={() => { setIsCatalogOpen(false); setBrowsingCourseId(null); }}
                className="bg-gray-900 text-white px-8 py-3 rounded-2xl font-black text-sm shadow-xl hover:bg-black transition-colors">
                إغلاق
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Main UI */}
      <div className="h-10 flex items-center justify-center bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest gap-3 shadow-inner">
        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
        بوابة نورة الذكية - متصلة بالخادم الرئيسي
      </div>

      <header className="bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-50 px-8 py-4 flex items-center justify-between shadow-sm" dir="rtl">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-pnu-purple rounded-2xl flex items-center justify-center text-white font-black shadow-lg border-b-2 border-pnu-gold transform -rotate-3">P</div>
          <h1 className="text-lg font-black text-gray-900 italic tracking-tight">مستشار نورة الذكي</h1>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => setIsCatalogOpen(true)} className="bg-white border-2 border-pnu-gold text-pnu-gold px-6 py-2.5 rounded-xl text-[11px] font-black hover:bg-pnu-gold hover:text-white transition-all shadow-sm">📚 كتالوج المواد</button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-8 mt-10 text-right" dir="rtl">
        <div className="flex gap-8 mb-12">
          <section className="bg-gradient-to-br from-[#4A148C] to-[#6A1B9A] p-12 rounded-[4rem] text-white shadow-2xl flex-1 relative overflow-hidden group">
            <div className="absolute -right-20 -top-20 w-80 h-80 bg-white/5 rounded-full blur-3xl group-hover:bg-white/10 transition-all duration-700"></div>
            <div className="relative z-10">
              <h2 className="text-3xl font-black italic mb-4 leading-tight">الخدمات</h2>
              <p className="opacity-90 text-lg max-w-xl font-medium leading-relaxed mb-3">نوفر أدوات تساعدك على إدارة يومك الجامعي بسهولة وتنظيم.</p>
              <p className="opacity-90 text-base max-w-xl font-medium leading-relaxed mb-6">يمكنك من خلال المنصة حل مشكلات الجدول الدراسي، العثور على بدائل للشعب، الوصول إلى معلوماتك الأكاديمية، تبادل الكتب، متابعة الرسائل الجامعية، والبحث عن موقع مكتب الدكتورة داخل الكلية.</p>
              <div className="mt-2">
                <h3 className="text-xl font-black mb-2">فريق التطوير:</h3>
                <p className="text-sm opacity-90">شهد السلطان · سارة التويم · جود الصقيهي · نورة الشهري</p>
              </div>
            </div>
          </section>

          <section className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 w-80 flex-shrink-0">
            <h4 className="text-base font-black text-gray-900 mb-3">إدارة الكلية</h4>
            <ul className="space-y-2 text-base font-bold text-gray-800 mb-5">
              <li>ممثلة الكلية: دانة الحمدي</li>
              <li>مسؤولة الإرشاد: أ. ريم الصالح</li>
              <li>وكيلة شؤون الطالبات: أ. أروى الضبعان</li>
              <li>وكيلة الشؤون التعليمية: د. سارة قرشي</li>
            </ul>
            <h4 className="text-base font-black text-gray-900 mb-1">الإشراف الأكاديمي</h4>
            <p className="text-base font-bold text-gray-800">د. إيمان الجبرتي</p>
          </section>
        </div>

        <section className="mb-16">
          <h3 className="text-2xl font-black text-gray-900 mb-6 flex items-center gap-3">✨ أدوات المعالجة الفورية</h3>


          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map(service => (
              <ServiceCard
                key={service.id}
                icon={service.icon}
                title={service.title}
                description={service.description}
                status={serviceStatuses[service.id]}
                isLoading={loadingService === service.id}
                onClick={() => runService(service.id as ServiceType)}
              />
            ))}
          </div>
        </section>

        <section className="bg-white p-10 rounded-[4rem] shadow-sm border border-gray-100 mb-16">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
            <div>
              <h3 className="text-2xl font-black text-gray-900">الأسئلة الذكية – كشك الإرشاد الأكاديمي</h3>
              <p className="text-sm text-gray-500 font-bold">اضغطي على السؤال لعرض الإجابة فورًا.</p>
            </div>
            <div className="bg-gray-50 text-gray-500 text-[11px] font-black px-4 py-2 rounded-full">
              شاشة لمس • إجابة واحدة في شاشة واحدة
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              {faqState.map(category => (
                <div key={category.id} className="bg-gray-50/70 border border-gray-100 rounded-[2rem] p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-2xl">{category.icon}</span>
                    <h4 className="text-lg font-black text-gray-900">{category.title}</h4>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {category.items.map(item => (
                      <div key={item.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedFaqId(item.id)}
                          className={`text-left w-full px-5 py-4 rounded-2xl font-black text-sm transition-all border ${selectedFaqId === item.id
                            ? 'bg-pnu-purple text-white border-pnu-purple shadow-lg'
                            : 'bg-white text-gray-800 border-gray-100 hover:border-pnu-purple'
                            }`}
                        >
                          {item.question}
                        </button>
                        {selectedFaqId === item.id && (
                          <div className="mt-2 p-3 bg-gray-50 rounded-xl text-sm font-bold text-gray-700">{item.answer}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-gray-50 border border-gray-100 rounded-[2.5rem] p-8 flex flex-col justify-between">

              <button
                type="button"
                onClick={() => setPendingModalOpen(true)}
                className="mt-8 w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-sm hover:bg-black transition-colors"
              >
                ما لقيتِ إجابتك؟
              </button>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="col-span-12 lg:col-span-8">
            <section className="bg-white p-10 rounded-[4rem] shadow-sm border border-gray-100 min-h-[500px]">
              <h3 className="text-2xl font-black text-gray-900 mb-8 flex items-center justify-between">
                <span>📅 الجدول الدراسي الحالي</span>
                <div className="flex items-center gap-3">
                  {schedule.length > 0 && (
                    <button
                      onClick={clearSchedule}
                      className="text-[10px] bg-red-50 text-red-500 px-4 py-2 rounded-full font-black hover:bg-red-500 hover:text-white transition-all flex items-center gap-2 border border-red-100"
                    >
                      <span>مسح الجدول بالكامل</span>
                      <span>🗑️</span>
                    </button>
                  )}
                  <span className="text-xs bg-pnu-purple/5 px-4 py-2 rounded-full text-pnu-purple font-black">{schedule.length} مواد مسجلة</span>
                </div>
              </h3>
              {schedule.length > 0 ? (
                <ScheduleGrid schedule={schedule} onRemove={removeCourse} />
              ) : (
                <div className="py-32 text-center border-4 border-dashed border-gray-50 rounded-[3.5rem] text-gray-300 font-black italic flex flex-col items-center gap-6">
                  <span className="text-7xl opacity-20 grayscale">📚</span>
                  <div className="space-y-2">
                    <p className="text-lg">جدولك فارغ حالياً</p>
                    <p className="text-[10px] opacity-60">أضيفي مواد من الكتالوج أو استخدمي خدمة "المحولات" للبدء</p>
                  </div>
                </div>
              )}
            </section>
          </div>

          <div className="col-span-12 lg:col-span-4">
            <section className="bg-white p-10 rounded-[3.5rem] shadow-xl border-t-8 border-pnu-purple relative overflow-hidden transition-all hover:shadow-2xl">
              <div className="absolute top-0 right-0 p-4 opacity-5 text-6xl font-black italic pointer-events-none">AI</div>
              <h3 className="font-black text-gray-900 text-lg mb-8 italic flex items-center gap-2">🤖 المستشار الذكي</h3>
              {aiAnalysis ? (

                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">

                  {/* أفضل الخيارات */}
                  {aiAnalysis.top_choices?.length > 0 && (
                    <div className="p-5 bg-pnu-purple/5 rounded-[2rem] border-r-8 border-pnu-purple shadow-sm">
                      <p className="text-[9px] font-black text-pnu-purple uppercase mb-2">أفضل الخيارات</p>
                      {aiAnalysis.top_choices.map((c: string, i: number) => (
                        <div key={i} className="flex gap-2 mb-2">
                          <span className="text-[10px] bg-pnu-purple text-white rounded-full w-5 h-5 flex items-center justify-center shrink-0 font-black">{i + 1}</span>
                          <p className="text-sm font-black text-gray-800 leading-relaxed">{c}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* الأسباب */}
                  {aiAnalysis.reasons?.length > 0 && (
                    <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                      <p className="text-[9px] font-black text-gray-400 uppercase mb-2">الأسباب</p>
                      {aiAnalysis.reasons.map((r: string, i: number) => (
                        <p key={i} className="text-[11px] font-bold text-gray-600 leading-relaxed">• {r}</p>
                      ))}
                    </div>
                  )}

                  {/* تحذيرات */}
                  {aiAnalysis.warnings?.some((w: string) => w !== '—') && (
                    <div className="bg-yellow-50 p-4 rounded-2xl border border-yellow-100">
                      <p className="text-[9px] font-black text-yellow-600 uppercase mb-2">⚠ تحذيرات</p>
                      {aiAnalysis.warnings.map((w: string, i: number) => (
                        <p key={i} className="text-[11px] font-bold text-yellow-700">• {w}</p>
                      ))}
                    </div>
                  )}

                  {/* الخطوات التالية */}
                  {aiAnalysis.next_steps?.length > 0 && (
                    <div className="bg-green-50 p-4 rounded-2xl border border-green-100">
                      <p className="text-[9px] font-black text-green-700 uppercase mb-2">الخطوات التالية</p>
                      {aiAnalysis.next_steps.map((s: string, i: number) => (
                        <p key={i} className="text-[11px] font-bold text-green-800">✓ {s}</p>
                      ))}
                    </div>
                  )}

                  {transferReport && (
                    <div className="mt-6 p-6 bg-purple-50 rounded-2xl border border-purple-200">
                      <h3 className="font-black text-purple-800 mb-3">
                        تقرير الطالبة المحولة
                      </h3>

                      <div className="mb-3">
                        <span className={`px-4 py-1 rounded-full text-xs font-black transition-all duration-500 shadow-sm
                          ${transferReport.status === "قيد المعالجة" ? "bg-yellow-100 text-yellow-700" : ""}
                          ${transferReport.status === "تم إخطار المرشدة" ? "bg-blue-100 text-blue-700" : ""}
                          ${transferReport.status === "تمت الموافقة" ? "bg-green-100 text-green-700" : ""}
                        `}>
                          {transferReport.status}
                        </span>
                      </div>

                      <p className="text-sm mb-2">
                        رقم الطلب: <span className="font-bold">{transferReport.requestId}</span>
                      </p>

                      <p className="text-sm mb-2">
                        المرشدة المعينة: <span className="font-bold">{transferReport.advisor}</span>
                      </p>

                      <p className="text-sm mb-2 font-bold">
                        المواد المقترحة:
                      </p>

                      <ul className="text-xs space-y-1">
                        {transferReport.remainingCourses.slice(0, 5).map(course => (
                          <li key={course.id}>• {course.code} - {course.name}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                </div>

              ) : (

                <div className="flex flex-col justify-between h-full pt-6">

                  <div className="bg-[#F3E8FF] text-gray-800 px-8 py-5 rounded-[2rem] text-center font-bold border-r-8 border-pnu-purple">
                    جدولك فارغ، لا يوجد ما لتصديره.
                  </div>

                  <div className="mt-6 w-full bg-gray-100 text-gray-400 py-4 rounded-[1.5rem] font-bold text-center">
                    أضيفي مواد ثم أعدي المحاولة.
                  </div>

                  <div className="flex justify-between items-center text-xs text-gray-400 pt-8">
                    <span className="uppercase tracking-wider">
                      LOCAL EXPORT
                    </span>
                  </div>

                </div>

              )}
            </section>


          </div>
        </div>

        <section className="bg-white p-8 rounded-[3rem] shadow-sm border border-gray-100 w-full mt-16">
          <h3 className="font-black text-gray-900 text-base mb-6 flex items-center gap-2">🔎 البحث السريع</h3>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-pnu-purple uppercase">ابحث عن الدكتورة</label>
              <input
                type="text"
                placeholder="مثال: نوره الغامدي"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-black font-black outline-none focus:ring-2 focus:ring-pnu-purple text-right"
                value={facultyQuery}
                onChange={(e) => setFacultyQuery(e.target.value)}
              />
              {!facultyQuery.trim() ? (
                <p className="text-[10px] text-gray-400 font-bold">اكتبي الاسم أو البريد الجامعي.</p>
              ) : facultyResults.length === 0 ? (
                <p className="text-[10px] text-gray-400 font-bold">ما لقيت نتائج مطابقة.</p>
              ) : (
                <div className="space-y-3">
                  {facultyResults.map((member) => (
                    <div key={member.email} className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                      <div className="text-sm font-black text-gray-900">{member.name}</div>
                      <div className="text-[10px] font-bold text-gray-500 mt-1">{member.email}</div>
                      <div className="text-[10px] font-bold text-pnu-purple mt-2">المكتب: {member.office}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2 border-t border-gray-100">
              <label className="text-[10px] font-black text-pnu-purple uppercase">أسئلة عامة</label>
              <input
                type="text"
                placeholder="مثال: أقرب مكينة طباعة"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-black font-black outline-none focus:ring-2 focus:ring-pnu-purple text-right"
                value={generalQuery}
                onChange={(e) => setGeneralQuery(e.target.value)}
              />
              {generalQuery.trim() && (
                <div className="p-4 bg-pnu-purple/5 rounded-2xl border border-pnu-purple/10 text-[11px] font-bold text-gray-700 leading-relaxed">
                  {generalAnswer}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;












