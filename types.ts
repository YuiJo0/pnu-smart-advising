export enum ServiceType {
  FULL_SECTIONS       = 'FULL_SECTIONS',
  CONFLICTS           = 'CONFLICTS',
  BACK_TO_BACK        = 'BACK_TO_BACK',
  EXCESSIVE_BREAKS    = 'EXCESSIVE_BREAKS',
  TRANSFER_STUDENT    = 'TRANSFER_STUDENT',
  ADVISOR_ASSIGNMENT  = 'ADVISOR_ASSIGNMENT',
  EXPORT_SCHEDULE     = 'EXPORT_SCHEDULE',
  BOOK_EXCHANGE       = 'BOOK_EXCHANGE',
  OPT_OUT_EMAILS      = 'OPT_OUT_EMAILS',
}

export interface Meeting {
  days:      string[];
  startTime: string;
  endTime:   string;
}

export interface Course {
  id:           string;
  code:         string;
  name:         string;
  subject:      string;
  subjectLabel: string;
}

export interface Section {
  id:            string;
  crn:           string;
  courseId:      string;
  sectionNumber: string;
  meetings:      Meeting[];
  availableSeats: number;
  totalSeats:    number;
  instructor:    string;
  creditHours:   number;
}

export interface Student {
  id:               string;
  name:             string;
  major:            string;
  level:            number;
  gpa:              number;
  isTransfer:       boolean;
  assignedAdvisor?: string;
}

export interface ScheduleItem {
  sectionId:     string;
  crn:           string;
  sectionNumber: string;   // e.g. "51U"
  courseCode:    string;
  courseName:    string;
  meetings:      Meeting[];
  subjectLabel:  string;
  creditHours:   number;
}

// ── UPDATED AIReasoning ───────────────────────────────────────────────────────
export interface AIReasoning {
  /** Ranked list of section CRNs or course codes (best first) */
  top_choices: string[];
  /** Arabic reason per choice */
  reasons:     string[];
  /** Potential issues to flag */
  warnings:    string[];
  /** Actionable Arabic instructions for the student */
  next_steps:  string[];

  // ── Legacy shims — kept so existing UI renders without change ────────────
  action:     string;   // = top_choices[0]
  reason:     string;   // = reasons[0]
  dataSource: string;
}

export interface SubjectOption {
  label: string;
  code:  string;
}

export interface FacultyMember {
  name:   string;
  email:  string;
  office: string;
}
