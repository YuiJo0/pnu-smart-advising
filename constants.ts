
import { Course, Section, Student, ServiceType, FacultyMember } from './types';

export const SUBJECT_OPTIONS = [
  { label: 'ذكا', code: 'ZKA' },
  { label: 'عال', code: 'AAL' },
  { label: 'تال', code: 'TAL' },
  { label: 'نال', code: 'NAL' },
  { label: 'ريض', code: 'MATH' },
];

export const MOCK_COURSES: Course[] = [
  { id: 'zka_210', code: 'ZKA 210', name: 'أساسيات الذكاء الاصطناعي', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_211', code: 'ZKA 211', name: 'التنقيب عن البيانات واسترجاع المعلومات', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_230', code: 'ZKA 230', name: 'خوارزميات الذكاء الاصطناعي', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_260', code: 'ZKA 260', name: 'الذكاء الاصطناعي وتقنية إدارة الأعمال', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_312', code: 'ZKA 312', name: 'الذكاء الاصطناعي المتقدم', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_324', code: 'ZKA 324', name: 'تعلم الآلة التطبيقي', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_350', code: 'ZKA 350', name: 'معالجة اللغات الطبيعية', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_360', code: 'ZKA 360', name: 'برمجة التطبيقات الذكية', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_441', code: 'ZKA 441', name: 'حركة و ديناميكية الروبوت', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_481', code: 'ZKA 481', name: 'مشروع التخرج (2)', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_490', code: 'ZKA 490', name: 'التدريب التعاوني', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_340', code: 'ZKA 340', name: 'مقدمة في الرؤية الآلية والروبوتات', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'nal_220', code: 'NAL 220', name: 'أساسيات قواعد البيانات', subject: 'NAL', subjectLabel: 'نال' },
  { id: 'math_103', code: 'MATH 103', name: 'التفاضل والتكامل 2', subject: 'MATH', subjectLabel: 'ريض' },
  { id: 'aal_212', code: 'AAL 212', name: 'هياكل البيانات', subject: 'AAL', subjectLabel: 'عال' },
  { id: 'aal_340', code: 'AAL 340', name: 'نظم التشغيل', subject: 'AAL', subjectLabel: 'عال' },
  { id: 'aal_385', code: 'AAL 385', name: 'هندسة البرمجيات', subject: 'AAL', subjectLabel: 'عال' },
  { id: 'tal_311', code: 'TAL 311', name: 'أمن المعلومات', subject: 'TAL', subjectLabel: 'تال' },
  { id: 'zka_320', code: 'ZKA 320', name: 'تعلم الآلة والتعرف على الأنماط', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_421', code: 'ZKA 421', name: 'مقدمة في التعلم العميق', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_461', code: 'ZKA 461', name: 'أنظمة قائمة على العملاء', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'zka_470', code: 'ZKA 470', name: 'الذكاء الاصطناعي للأمن السيبراني', subject: 'ZKA', subjectLabel: 'ذكا' },
  { id: 'aal_205', code: 'AAL 205', name: 'عمارة وتنظيم الحاسبات', subject: 'AAL', subjectLabel: 'عال' },
  { id: 'aal_351', code: 'aal 351', name: 'التفاعل بين الإنسان والحاسب', subject: 'AAL', subjectLabel: 'عال' },
  { id: 'aal_380', code: 'AAL 380', name: 'أخلاقيات المهنة', subject: 'AAL', subjectLabel: 'عال' },
  { id: 'tal_221', code: 'TAL 221', name: 'أساسيات شبكات الحاسب', subject: 'TAL', subjectLabel: 'تال' },
  { id: 'nal_350', code: 'NAL 350', name: 'إدارة المشاريع', subject: 'NAL', subjectLabel: 'نال' },
  { id: 'math_367', code: 'MATH 367', name: 'نظرية الاحتمالات', subject: 'MATH', subjectLabel: 'ريض' },


];

export const MOCK_SECTIONS: Section[] = [

  //أنظمة قائمة على العملاء
  { id: 'zka461_71U', crn: '14128', courseId: 'zka_461', sectionNumber: '71U', availableSeats: 3, totalSeats: 25, instructor: 'جود صقر عزيز العنزي / ايمان عطالله حصاني الجبرتي', creditHours: 3, meetings: [{ days: ['WED'], startTime: '13:00', endTime: '13:50' }, { days: ['WED'], startTime: '14:00', endTime: '14:50' }, { days: ['MON'], startTime: '13:00', endTime: '14:40' }] },
  { id: 'zka461_72U', crn: '14741', courseId: 'zka_461', sectionNumber: '72U', availableSeats: 6, totalSeats: 25, instructor: 'ايمان عطالله حصاني الجبرتي / جود صقر عزيز العنزي', creditHours: 3, meetings: [{ days: ['WED'], startTime: '15:00', endTime: '15:50' }, { days: ['WED'], startTime: '16:00', endTime: '16:50' }, { days: ['MON'], startTime: '15:00', endTime: '16:40' }] },

  // الذكاء الاصطناعي للأمن السيبراني
  { id: 'zka470_71U', crn: '18246', courseId: 'zka_470', sectionNumber: '71U', availableSeats: 2, totalSeats: 25, instructor: 'حميدة نزال سالم العنزي', creditHours: 3, meetings: [{ days: ['WED'], startTime: '15:00', endTime: '15:50' }, { days: ['WED'], startTime: '16:00', endTime: '16:50' }, { days: ['MON'], startTime: '15:00', endTime: '16:40' }] },
  { id: 'zka470_72U', crn: '18271', courseId: 'zka_470', sectionNumber: '72U', availableSeats: 8, totalSeats: 25, instructor: 'حميدة نزال سالم العنزي', creditHours: 3, meetings: [{ days: ['WED'], startTime: '13:00', endTime: '13:50' }, { days: ['WED'], startTime: '14:00', endTime: '14:50' }, { days: ['MON'], startTime: '13:00', endTime: '14:40' }] },

  // التفاعل بين الانسان والحاسب
  { id: 'aal351_61U', crn: '21895', courseId: 'aal_351', sectionNumber: '61U', availableSeats: 7, totalSeats: 25, instructor: 'رهف حامد دخيل الله العلياني', creditHours: 3, meetings: [{ days: ['THU'], startTime: '08:00', endTime: '09:40' }, { days: ['THU'], startTime: '11:00', endTime: '11:50' }, { days: ['WED'], startTime: '13:00', endTime: '13:50' }] },
  { id: 'aal351_62U', crn: '21978', courseId: 'aal_351', sectionNumber: '62U', availableSeats: 2, totalSeats: 25, instructor: 'شيخة سعد مبارك الدوسري', creditHours: 3, meetings: [{ days: ['SUN'], startTime: '10:00', endTime: '11:40' }, { days: ['SUN'], startTime: '13:00', endTime: '13:50' }, { days: ['TUE'], startTime: '11:00', endTime: '11:50' }] },

  // إدارة المشاريع
  { id: 'nal350_61U', crn: '21912', courseId: 'nal_350', sectionNumber: '61U', availableSeats: 3, totalSeats: 25, instructor: 'ساليه بينتي ساكري', creditHours: 3, meetings: [{ days: ['SUN'], startTime: '14:00', endTime: '14:50' }, { days: ['SUN'], startTime: '15:00', endTime: '15:50' }, { days: ['MON'], startTime: '13:00', endTime: '14:40' }] },
  { id: 'nal350_62U', crn: '21972', courseId: 'nal_350', sectionNumber: '62U', availableSeats: 4, totalSeats: 25, instructor: 'منال عبدالله صالح الدهش', creditHours: 3, meetings: [{ days: ['THU'], startTime: '08:00', endTime: '09:40' }, { days: ['TUE'], startTime: '08:00', endTime: '08:50' }, { days: ['TUE'], startTime: '09:00', endTime: '09:50' }] },

  // أمن المعلومات
  { id: 'tal311_51U', crn: '12763', courseId: 'tal_311', sectionNumber: '51U', availableSeats: 5, totalSeats: 25, instructor: 'عالية احمد سعيد الشهري', creditHours: 3, meetings: [{ days: ['SUN'], startTime: '10:00', endTime: '11:40' }, { days: ['TUE'], startTime: '10:00', endTime: '10:50' }, { days: ['TUE'], startTime: '11:00', endTime: '11:50' }] },
  { id: 'tal311_52U', crn: '12788', courseId: 'tal_311', sectionNumber: '52U', availableSeats: 2, totalSeats: 25, instructor: 'عالية احمد سعيد الشهري', creditHours: 3, meetings: [{ days: ['SUN'], startTime: '08:00', endTime: '09:40' }, { days: ['TUE'], startTime: '08:00', endTime: '08:50' }, { days: ['TUE'], startTime: '09:00', endTime: '09:50' }] },

  //هندسة البرمجيات
  { id: 'aal385_51U', crn: '12762', courseId: 'aal_385', sectionNumber: '51U', availableSeats: 7, totalSeats: 25, instructor: 'اعتدال عبدالعزيز محمد عبدالكريم / سديم عبدالله ابراهيم الحرقوص', creditHours: 3, meetings: [{ days: ['WED'], startTime: '10:00', endTime: '11:40' }, { days: ['MON'], startTime: '10:00', endTime: '10:50' }, { days: ['MON'], startTime: '11:00', endTime: '11:50' }] },
  { id: 'aal385_52U', crn: '12782', courseId: 'aal_385', sectionNumber: '52U', availableSeats: 10, totalSeats: 25, instructor: 'أمل عبدالله البجيدي العنزي / دعاء سامي ابو سريع عبدالمجيد', creditHours: 3, meetings: [{ days: ['WED'], startTime: '10:00', endTime: '10:50' }, { days: ['WED'], startTime: '11:00', endTime: '11:50' }, { days: ['MON'], startTime: '10:00', endTime: '11:40' }] },

  // نظم التشغيل
  { id: 'aal340_51U', crn: '12756', courseId: 'aal_340', sectionNumber: '51U', availableSeats: 2, totalSeats: 25, instructor: 'وجدان فارس رزق الطويرقي / ندى عبدالله عايض الرحيلي / حنان محمد العربي كرامتي', creditHours: 3, meetings: [{ days: ['WED'], startTime: '08:00', endTime: '09:40' }, { days: ['MON'], startTime: '08:00', endTime: '08:50' }, { days: ['MON'], startTime: '09:00', endTime: '09:50' }] },
  { id: 'aal340_52U', crn: '12778', courseId: 'aal_340', sectionNumber: '52U', availableSeats: 3, totalSeats: 25, instructor: 'خوله خالد الخضير / نجاح محمد فهد السبيعي / تهاني سماح عماش المطيري', creditHours: 3, meetings: [{ days: ['WED'], startTime: '08:00', endTime: '08:50' }, { days: ['WED'], startTime: '09:00', endTime: '09:50' }, { days: ['MON'], startTime: '08:00', endTime: '09:40' }] },

  // مقدمة في الرؤية الآلية والروبوتات
  { id: 'zka340_51U', crn: '12765', courseId: 'zka_340', sectionNumber: '51U', availableSeats: 1, totalSeats: 25, instructor: 'نوري زهرة سهيل احمد', creditHours: 3, meetings: [{ days: ['WED'], startTime: '14:00', endTime: '14:50' }, { days: ['WED'], startTime: '15:00', endTime: '15:50' }, { days: ['MON'], startTime: '13:00', endTime: '14:40' }] },
  { id: 'zka340_52U', crn: '12789', courseId: 'zka_340', sectionNumber: '52U', availableSeats: 6, totalSeats: 25, instructor: 'نوري زهرة سهيل احمد', creditHours: 3, meetings: [{ days: ['SUN'], startTime: '10:00', endTime: '11:40' }, { days: ['TUE'], startTime: '10:00', endTime: '10:50' }, { days: ['TUE'], startTime: '11:00', endTime: '11:50' }] },

  //تعلم الآلة والتعرف على الأنماط
  { id: 'zka320_51U', crn: '12750', courseId: 'zka_320', sectionNumber: '51U', availableSeats: 1, totalSeats: 25, instructor: 'هديل احمد حسن شبيه', creditHours: 3, meetings: [{ days: ['THU'], startTime: '08:00', endTime: '08:50' }, { days: ['THU'], startTime: '09:00', endTime: '09:50' }, { days: ['TUE'], startTime: '08:00', endTime: '09:40' }] },
  { id: 'zka320_52U', crn: '12774', courseId: 'zka_320', sectionNumber: '52U', availableSeats: 5, totalSeats: 25, instructor: 'هديل احمد حسن شبيه', creditHours: 3, meetings: [{ days: ['THU'], startTime: '13:00', endTime: '13:50' }, { days: ['THU'], startTime: '14:00', endTime: '14:50' }, { days: ['TUE'], startTime: '13:00', endTime: '14:40' }] },

  // مقدمة في التعلم العميق
  { id: 'zka421_51U', crn: '12760', courseId: 'zka_421', sectionNumber: '51U', availableSeats: 6, totalSeats: 25, instructor: 'نيتا ريكا تيڤارجين سيغاكومار', creditHours: 3, meetings: [{ days: ['THU'], startTime: '13:00', endTime: '14:40' }, { days: ['TUE'], startTime: '13:00', endTime: '13:50' }, { days: ['TUE'], startTime: '14:00', endTime: '14:50' }] },
  { id: 'zka421_52U', crn: '12779', courseId: 'zka_421', sectionNumber: '52U', availableSeats: 6, totalSeats: 25, instructor: 'نيتا ريكا تيڤارجين سيغاكومار', creditHours: 3, meetings: [{ days: ['WED'], startTime: '14:00', endTime: '15:40' }, { days: ['MON'], startTime: '13:00', endTime: '13:50' }, { days: ['MON'], startTime: '14:00', endTime: '14:50' }] },

  //أخلاقيات المهنة 
  { id: 'aal380_41U', crn: '21836', courseId: 'aal_380', sectionNumber: '41U', availableSeats: 1, totalSeats: 25, instructor: 'أفنان مشبب مرضي الشهري', creditHours: 3, meetings: [{ days: ['THU'], startTime: '13:00', endTime: '13:50' }] },
  { id: 'aal380_42U', crn: '23259', courseId: 'aal_380', sectionNumber: '42U', availableSeats: 3, totalSeats: 25, instructor: 'ريم الصالح', creditHours: 3, meetings: [{ days: ['TUE'], startTime: '14:00', endTime: '14:50' }] },

  //نظرية الاحتمالات
  { id: 'math367_41U', crn: '20399', courseId: 'math_367', sectionNumber: '41U', availableSeats: 3, totalSeats: 25, instructor: 'سهام ناصر علي الصبيح / عهود علي صالح القاسم', creditHours: 3, meetings: [{ days: ['SUN'], startTime: '14:00', endTime: '14:50' }, { days: ['MON'], startTime: '13:00', endTime: '14:40' }] },

  //عمارة وتنظيم الحاسبات
  { id: 'aal205_41U', crn: '21832', courseId: 'aal_205', sectionNumber: '41U', availableSeats: 2, totalSeats: 25, instructor: 'لين أحمد عبدالرحمن الدعيج / فاتن محمد المختار علي بنحميده / حنان حسن علي عدلان', creditHours: 3, meetings: [{ days: ['THU'], startTime: '10:00', endTime: '11:40' }, { days: ['MON'], startTime: '10:00', endTime: '11:40' }] },
  { id: 'aal205_42U', crn: '21880', courseId: 'aal_205', sectionNumber: '42U', availableSeats: 8, totalSeats: 25, instructor: 'حنان حسن علي عدلان / لين أحمد عبدالرحمن الدعيج / فاتن محمد المختار علي بنحميده', creditHours: 3, meetings: [{ days: ['SUN'], startTime: '10:00', endTime: '11:40' }, { days: ['TUE'], startTime: '13:00', endTime: '14:40' }] },

  //أساسيات شبكات الحاسب
  { id: 'tal221_41U', crn: '21815', courseId: 'tal_221', sectionNumber: '41U', availableSeats: 10, totalSeats: 25, instructor: 'شروق الصالح', creditHours: 3, meetings: [{ days: ['SUN'], startTime: '10:00', endTime: '11:40' }, { days: ['TUE'], startTime: '10:00', endTime: '10:50' }, { days: ['TUE'], startTime: '11:00', endTime: '11:50' }] },
  { id: 'tal221_42U', crn: '21853', courseId: 'tal_221', sectionNumber: '42U', availableSeats: 1, totalSeats: 25, instructor: 'هدى عبدالرحمن علي آل عيسى', creditHours: 3, meetings: [{ days: ['WED'], startTime: '08:00', endTime: '09:40' }, { days: ['MON'], startTime: '08:00', endTime: '08:50' }, { days: ['MON'], startTime: '09:00', endTime: '09:50' }] },

  //هياكل البيانات
  { id: 'aal212_31U', crn: '12702', courseId: 'aal_212', sectionNumber: '31U', availableSeats: 25, totalSeats: 46, instructor: 'ياسمين سالم عبدالرحمن البراك', creditHours: 3, meetings: [{ days: ['SUN'], startTime: '08:00', endTime: '09:40' }, { days: ['TUE'], startTime: '08:00', endTime: '08:50' }, { days: ['TUE'], startTime: '09:00', endTime: '09:50' }] },
  { id: 'aal212_32U', crn: '12722', courseId: 'aal_212', sectionNumber: '32U', availableSeats: 5, totalSeats: 25, instructor: 'أثيرة محمد عبدالله الصغير / ديمه محمد حمد المحنيف / ساره عبدالكريم عبدالله الزكري', creditHours: 3, meetings: [{ days: ['WED'], startTime: '08:00', endTime: '08:50' }, { days: ['WED'], startTime: '09:00', endTime: '09:50' }, { days: ['MON'], startTime: '08:00', endTime: '09:40' }] },

  // أساسيات قواعد البيانات
  { id: 'nal220_31U', crn: '12673', courseId: 'nal_220', sectionNumber: '31U', availableSeats: 7, totalSeats: 25, instructor: 'لما عبدالعزيز الحميدي / ريما احمد عبدالرحمن الشدي / خلود محمد صالح بلسه', creditHours: 3, meetings: [{ days: ['THU'], startTime: '08:00', endTime: '09:40' }, { days: ['WED'], startTime: '10:00', endTime: '11:40' }, { days: ['MON'], startTime: '10:00', endTime: '10:50' }] },
  { id: 'nal220_33U', crn: '12732', courseId: 'nal_220', sectionNumber: '33U', availableSeats: 3, totalSeats: 25, instructor: 'شهد عبدالعزيز عبدالرحمن الشيحة / نوف عبدالله سليمان المجلي', creditHours: 3, meetings: [{ days: ['THU'], startTime: '10:00', endTime: '11:40' }, { days: ['WED'], startTime: '14:00', endTime: '14:50' }, { days: ['TUE'], startTime: '13:00', endTime: '14:40' }] },

  // التفاضل والتكامل 2
  { id: 'math103_31U', crn: '15152', courseId: 'math_103', sectionNumber: '31U', availableSeats: 2, totalSeats: 25, instructor: 'هند عبدالله ابراهيم الذكري / هديل ناصر محمد الخالدي', creditHours: 3, meetings: [{ days: ['SUN'], startTime: '10:00', endTime: '11:40' }, { days: ['TUE'], startTime: '10:00', endTime: '10:50' }, { days: ['TUE'], startTime: '11:00', endTime: '11:50' }] },
  { id: 'math103_33U', crn: '15166', courseId: 'math_103', sectionNumber: '33U', availableSeats: 8, totalSeats: 25, instructor: 'أمال سعد سعيد العلي / هبه عادل حامد اللهيبي', creditHours: 3, meetings: [{ days: ['SUN'], startTime: '13:00', endTime: '14:40' }, { days: ['TUE'], startTime: '13:00', endTime: '13:50' }, { days: ['WED'], startTime: '14:00', endTime: '14:50' }] },

  //أساسيات الذكاء الاصطناعي 
  { id: 'zka210_31U', crn: '12680', courseId: 'zka_210', sectionNumber: '31U', availableSeats: 3, totalSeats: 25, instructor: 'منال علي عيسى الهلالي', creditHours: 3, meetings: [{ days: ['WED'], startTime: '08:00', endTime: '09:40' }, { days: ['MON'], startTime: '08:00', endTime: '08:50' }, { days: ['MON'], startTime: '09:00', endTime: '09:50' }] },
  { id: 'zka210_32U', crn: '12730', courseId: 'zka_210', sectionNumber: '32U', availableSeats: 4, totalSeats: 25, instructor: 'منال علي عيسى الهلالي', creditHours: 3, meetings: [{ days: ['WED'], startTime: '10:00', endTime: '11:40' }, { days: ['MON'], startTime: '10:00', endTime: '10:50' }, { days: ['MON'], startTime: '11:00', endTime: '11:50' }] },

  // ZKA 211 - التنقيب عن البيانات
  { id: 'zka211_41U', crn: '21821', courseId: 'zka_211', sectionNumber: '41U', availableSeats: 1, totalSeats: 23, instructor: 'حنان كرامتي', creditHours: 3, meetings: [{ days: ['SUN', 'TUE'], startTime: '08:00', endTime: '09:40' }] },
  { id: 'zka211_42U', crn: '21871', courseId: 'zka_211', sectionNumber: '42U', availableSeats: 0, totalSeats: 23, instructor: 'حنان كرامتي', creditHours: 3, meetings: [{ days: ['MON', 'WED'], startTime: '10:00', endTime: '11:50' }] },
  { id: 'zka211_43U', crn: '21922', courseId: 'zka_211', sectionNumber: '43U', availableSeats: 0, totalSeats: 23, instructor: 'حنان كرامتي', creditHours: 3, meetings: [{ days: ['SUN', 'TUE'], startTime: '10:00', endTime: '11:50' }] },
  { id: 'zka211_44U', crn: '24786', courseId: 'zka_211', sectionNumber: '44U', availableSeats: 13, totalSeats: 23, instructor: 'حنان كرامتي', creditHours: 3, meetings: [{ days: ['MON', 'WED'], startTime: '08:00', endTime: '09:50' }] },

  // ZKA 230 - خوارزميات الذكاء الاصطناعي
  { id: 'zka230_41U', crn: '21825', courseId: 'zka_230', sectionNumber: '41U', availableSeats: 2, totalSeats: 23, instructor: 'ساره قرشي', creditHours: 3, meetings: [{ days: ['MON', 'WED'], startTime: '08:00', endTime: '09:50' }] },
  { id: 'zka230_42U', crn: '21875', courseId: 'zka_230', sectionNumber: '42U', availableSeats: 8, totalSeats: 23, instructor: 'ساره قرشي', creditHours: 3, meetings: [{ days: ['TUE', 'THU'], startTime: '10:00', endTime: '11:50' }] },
  { id: 'zka230_43U', crn: '21937', courseId: 'zka_230', sectionNumber: '43U', availableSeats: 1, totalSeats: 23, instructor: 'ساره قرشي', creditHours: 3, meetings: [{ days: ['MON', 'WED'], startTime: '10:00', endTime: '11:50' }] },
  { id: 'zka230_44U', crn: '24787', courseId: 'zka_230', sectionNumber: '44U', availableSeats: 3, totalSeats: 23, instructor: 'ساره قرشي', creditHours: 3, meetings: [{ days: ['TUE', 'THU'], startTime: '08:00', endTime: '09:50' }] },

  // ZKA 260
  { id: 'zka260_0', crn: '27744', courseId: 'zka_260', sectionNumber: '0', availableSeats: 11, totalSeats: 30, instructor: 'بثينه عادل ابودا دمق', creditHours: 3, meetings: [{ days: ['TUE'], startTime: '09:00', endTime: '11:30' }] },

  // ZKA 312 - الذكاء الاصطناعي المتقدم
  { id: 'zka312_61U', crn: '24798', courseId: 'zka_312', sectionNumber: '61U', availableSeats: 0, totalSeats: 23, instructor: 'نهى ناصر الدوسري', creditHours: 3, meetings: [{ days: ['SUN', 'TUE'], startTime: '08:00', endTime: '09:50' }] },
  { id: 'zka312_63U', crn: '24806', courseId: 'zka_312', sectionNumber: '63U', availableSeats: 1, totalSeats: 23, instructor: 'ديما أديب الشعيبي', creditHours: 3, meetings: [{ days: ['MON', 'WED'], startTime: '10:00', endTime: '11:50' }] },

  // ZKA 324 - تعلم الآلة التطبيقي
  { id: 'zka324_62U', crn: '27351', courseId: 'zka_324', sectionNumber: '62U', availableSeats: 5, totalSeats: 23, instructor: 'هديل احمد شيبه', creditHours: 3, meetings: [{ days: ['TUE', 'THU'], startTime: '13:00', endTime: '14:50' }] },
  { id: 'zka324_64U', crn: '27376', courseId: 'zka_324', sectionNumber: '64U', availableSeats: 4, totalSeats: 23, instructor: 'هديل احمد شيبه', creditHours: 3, meetings: [{ days: ['TUE', 'THU'], startTime: '10:00', endTime: '11:50' }] },

  // ZKA 350 - معالجة اللغات الطبيعية
  { id: 'zka350_61U', crn: '21886', courseId: 'zka_350', sectionNumber: '61U', availableSeats: 0, totalSeats: 23, instructor: 'بدر هديريس الديحاني', creditHours: 3, meetings: [{ days: ['SUN', 'TUE'], startTime: '10:00', endTime: '11:50' }] },
  { id: 'zka350_62U', crn: '21958', courseId: 'zka_350', sectionNumber: '62U', availableSeats: 3, totalSeats: 23, instructor: 'بدر هديريس الديحاني', creditHours: 3, meetings: [{ days: ['SUN', 'TUE', 'THU'], startTime: '08:00', endTime: '11:40' }] },
  { id: 'zka350_63U', crn: '24808', courseId: 'zka_350', sectionNumber: '63U', availableSeats: 1, totalSeats: 23, instructor: 'بدر هديريس الديحاني', creditHours: 3, meetings: [{ days: ['MON', 'TUE', 'THU'], startTime: '13:00', endTime: '14:50' }] },
  { id: 'zka350_64U', crn: '24814', courseId: 'zka_350', sectionNumber: '64U', availableSeats: 6, totalSeats: 23, instructor: 'بدر هديريس الديحاني', creditHours: 3, meetings: [{ days: ['MON', 'TUE', 'THU'], startTime: '13:00', endTime: '16:40' }] },

  // ZKA 360 - برمجة التطبيقات الذكية
  { id: 'zka360_61U', crn: '21888', courseId: 'zka_360', sectionNumber: '61U', availableSeats: 0, totalSeats: 23, instructor: 'ايمان عطالله الجبرتي', creditHours: 3, meetings: [{ days: ['MON', 'WED'], startTime: '08:00', endTime: '09:40' }] },
  { id: 'zka360_62U', crn: '21967', courseId: 'zka_360', sectionNumber: '62U', availableSeats: 1, totalSeats: 23, instructor: 'ايمان عطالله الجبرتي', creditHours: 3, meetings: [{ days: ['MON', 'WED'], startTime: '10:00', endTime: '11:40' }] },
  { id: 'zka360_63U', crn: '24802', courseId: 'zka_360', sectionNumber: '63U', availableSeats: 5, totalSeats: 23, instructor: 'ايمان عطالله الجبرتي', creditHours: 3, meetings: [{ days: ['TUE', 'THU'], startTime: '15:00', endTime: '16:40' }] },
  { id: 'zka360_64U', crn: '24811', courseId: 'zka_360', sectionNumber: '64U', availableSeats: 5, totalSeats: 23, instructor: 'ايمان عطالله الجبرتي', creditHours: 3, meetings: [{ days: ['TUE', 'THU'], startTime: '13:00', endTime: '14:40' }] },

  // ZKA 441 - حركة و ديناميكية الروبوت
  { id: 'zka441_61U', crn: '21891', courseId: 'zka_441', sectionNumber: '61U', availableSeats: 0, totalSeats: 23, instructor: 'نوري زهرة سهيل احمد', creditHours: 3, meetings: [{ days: ['MON', 'WED'], startTime: '10:00', endTime: '11:50' }] },
  { id: 'zka441_62U', crn: '21961', courseId: 'zka_441', sectionNumber: '62U', availableSeats: 1, totalSeats: 23, instructor: 'نوري زهرة سهيل احمد', creditHours: 3, meetings: [{ days: ['MON', 'WED'], startTime: '08:00', endTime: '09:50' }] },
  { id: 'zka441_63U', crn: '24803', courseId: 'zka_441', sectionNumber: '63U', availableSeats: 2, totalSeats: 23, instructor: 'نوري زهرة سهيل احمد', creditHours: 3, meetings: [{ days: ['SUN', 'MON', 'TUE'], startTime: '13:00', endTime: '14:40' }] },
  { id: 'zka441_64U', crn: '24812', courseId: 'zka_441', sectionNumber: '64U', availableSeats: 7, totalSeats: 23, instructor: 'نوري زهرة سهيل احمد', creditHours: 3, meetings: [{ days: ['SUN', 'MON', 'TUE'], startTime: '14:00', endTime: '16:50' }] },

  // ZKA 481 - مشروع التخرج (2)
  { id: 'zka481_8HU', crn: '25770', courseId: 'zka_481', sectionNumber: '8HU', availableSeats: 0, totalSeats: 4, instructor: 'نوره صالح محمد الغامدي', creditHours: 3, meetings: [{ days: ['FRI'], startTime: '08:00', endTime: '11:40' }] },

  // ZKA 490 - التدريب التعاوني
  { id: 'zka490_81U', crn: '22700', courseId: 'zka_490', sectionNumber: '81U', availableSeats: 7, totalSeats: 20, instructor: 'فوزية سعيد القحطاني', creditHours: 6, meetings: [{ days: ['SUN', 'MON', 'TUE', 'WED', 'THU'], startTime: '09:00', endTime: '11:30' }] },
  { id: 'zka490_82U', crn: '24243', courseId: 'zka_490', sectionNumber: '82U', availableSeats: 8, totalSeats: 20, instructor: 'ساره عبدالكريم الزكري', creditHours: 6, meetings: [{ days: ['SUN', 'MON', 'TUE', 'WED', 'THU'], startTime: '09:00', endTime: '11:30' }] },
  { id: 'zka490_83U', crn: '24250', courseId: 'zka_490', sectionNumber: '83U', availableSeats: 5, totalSeats: 20, instructor: 'رندا ابراهيم الجهني', creditHours: 6, meetings: [{ days: ['SUN', 'MON', 'TUE', 'WED', 'THU'], startTime: '09:00', endTime: '11:30' }] },
];

export const CURRENT_STUDENT: Student = {
  id: '444001234',
  name: 'نورة عبدالرحمن',
  major: 'ذكاء اصطناعي',
  level: 6,
  gpa: 4.85,
  isTransfer: false,
};

export const SERVICES = [
  { id: ServiceType.FULL_SECTIONS, title: 'شعب مغلّقة؟ نحلها!', icon: '📋', description: 'إذا قفلت عليك كل الشُعب، ندور لك شُعب ثانية مفتوحة تناسب جدولك.' },
  { id: ServiceType.CONFLICTS, title: 'عندك تعارض بالوقت؟', icon: '⚖️', description: 'نبحث عن شُعب بديلة تنهي أي تداخل في جدولك الدراسي.' },
  { id: ServiceType.EXCESSIVE_BREAKS, title: 'بريكك طويل بزيادة؟', icon: '⏳', description: 'تعبتي من الانتظار؟ نقرب محاضراتك لبعض ونختصر يومك.' },
  { id: ServiceType.TRANSFER_STUDENT, title: 'للمحولات (المعادلة)', icon: '🔄', description: 'نشوف المواد اللي عادلوها لك ونرتبها بجدولك الذكي.' },
  { id: ServiceType.ADVISOR_ASSIGNMENT, title: 'طالبة جديدة؟', icon: '🎓', description: 'نساعدك في الوصول لمرشدتك الأكاديمية لمتابعة حالتك.' },
  { id: ServiceType.EXPORT_SCHEDULE, title: 'تصدير الجدول كصورة', icon: '🖼️', description: 'احفظي جدولك صورة PNG جاهزة للمشاركة أو الطباعة.' },
  { id: ServiceType.BOOK_EXCHANGE, title: 'تبادل الكتب', icon: '📚', description: 'أعلني عن كتاب أو اطّلعي على كتب متاحة للتبديل أو التنازل.' },
  { id: ServiceType.OPT_OUT_EMAILS, title: 'ما توصلك رسائل الكلية؟', icon: '📭', description: 'عبي بياناتك لتصلك رسائل الكلية' },
];

export const FACULTY_MEMBERS: FacultyMember[] = [
  { name: 'أمل حميدي الحربي', email: 'ahalharbi@pnu.edu.sa', office: '2.501.45' },
  { name: 'أماني عبدالرحمن البريكان', email: 'aaalbraikan@pnu.edu.sa', office: '2.501.13' },
  { name: 'فدوى الرويس', email: 'FMARowais@pnu.edu.sa', office: '2.501.17' },
  { name: 'نوره صالح الغامدي', email: 'NOSAlghamdi@pnu.edu.sa', office: '2.501.35' },
  { name: 'هديل احمد شيبه', email: 'hashaiba@pnu.edu.sa', office: '2.501.09' },
  { name: 'حنان حسني', email: 'HAHosni@pnu.edu.sa', office: '2.501.25' },
  { name: 'رندا الجبني', email: 'RlAljohani@pnu.edu.sa', office: '2.501.42' },
  { name: 'ندى الزبن', email: 'nialzaben@pnu.edu.sa', office: '2.501.42' },
  { name: 'أحمد إبراهيم', email: 'azibrahim@pnu.edu.sa', office: '1.102.02' },
  { name: 'اعتدال العبد الكريم', email: 'eaalabdulkareem@pnu.edu.sa', office: '2.501.40' },
  { name: 'أمل علي الحصان', email: 'AAAAlhussan@pnu.edu.sa', office: '2.505.13' },
  { name: 'إيمان محمد فلالي', email: 'imfilali@pnu.edu.sa', office: '2.505.25' },
  { name: 'إيمان عبدالله الدخيل', email: 'eaaldakheel@pnu.edu.sa', office: '2.501.37' },
  { name: 'حفيظة البادي أحمد', email: 'haelbadie@pnu.edu.sa', office: '2.501.31' },
  { name: 'حنان عبدالرحمن الجعيد', email: 'haaljuaid@pnu.edu.sa', office: '2.501.15' },
  { name: 'حنان حسن عدلان', email: 'hahassan@pnu.edu.sa', office: '2.501.33' },
  { name: 'حنان محمد العربي كرامتي', email: 'hmkaramti@pnu.edu.sa', office: '2.505.11' },
  { name: 'دعاء سامي ابوسريع', email: 'dskhafga@pnu.edu.sa', office: '2.0501.41' },
  { name: 'سارة عبد الوهاب قرشي', email: 'saabdelghani@pnu.edu.sa', office: '2.501.23' },
  { name: 'سارة الحماد', email: 'smalhammad@pnu.edu.sa', office: '2.50535' },
  { name: 'سوسن القحطاني', email: 'saalqhtani@pnu.edu.sa', office: '-' },
  { name: 'شيخة الدوسري', email: 'ssAldossary@pnu.edu.sa', office: '2.501.27' },
  { name: 'عبير عبدالعزيز العرفج', email: 'aaalarfaj@pnu.edu.sa', office: '2.501.47' },
  { name: 'فاتن محمد المختارين حميدة', email: 'FMBenHmida@pnu.edu.sa', office: '2.505.09' },
  { name: 'فاتن خالد كريم', email: 'FKDIAALDIN@PNU.EDU.SA', office: '2.505.07' },
  { name: 'كاشيش أرا شاكيل', email: 'kashakil@pnu.edu.sa', office: '2.505.19' },
  { name: 'كاهكشان تبسم محمد', email: 'ktosman@pnu.edu.sa', office: '2.501.11' },
  { name: 'مريم فريد الحجوني', email: 'mfhaojouni@pnu.edu.sa', office: '2.501.44' },
  { name: 'منى ممدوح جمجوم', email: 'mmjamjoom@pnu.edu.sa', office: '2.501.39' },
  { name: 'ناثيا ريكا سيفاكومار', email: 'NRRaveendiran@pnu.edu.sa', office: '2.501.9' },
  { name: 'نجاح السبيعي', email: 'nmoalsubaie@pnu.edu.sa', office: '2.50146' },
  { name: 'ندى أحمد محمد نور', email: 'naessa@pnu.edu.sa', office: '2.501.29' },
  { name: 'منى عبد الله الدعيلج', email: 'maalduailej@pnu.edu.sa', office: '2.501.37' },
  { name: 'نورزهراء سهيل أحمد', email: 'NSMahamidRasool@pnu.edu.sa', office: '2.501.19' },
  { name: 'بدرية سليمان الفرهود', email: 'bsalfurhood@pnu.edu.sa', office: '2.501.1' },
  { name: 'أروى خالد الضبعان', email: 'akaldaban@pnu.edu.sa', office: '2.505.39' },
  { name: 'آمال أنس صنبع', email: 'AASunba@pnu.edu.sa', office: '2.505.02' },
  { name: 'رزان إبراهيم العقيل', email: 'rialaqeel@pnu.edu.sa', office: '2.505.41' },
  { name: 'ريم عبدالرحمن الصالح', email: 'raalsalih@pnu.edu.sa', office: '2.505.23' },
  { name: 'ضحى عبدالقادر المزروع', email: 'dabdalmazro@pnu.edu.sa', office: '20505.45' },
  { name: 'فاطمة حمدان العنزي', email: 'fhalanizi@pnu.edu.sa', office: '2.505.29' },
  { name: 'فريدة نافع المطيري', email: 'fnalmutairi@pnu.edu.sa', office: '2.505.05' },
  { name: 'فوزية سعيد القحطاني', email: 'fsalqahtani@pnu.edu.sa', office: '2.501.07' },
  { name: 'ليلى ابراهيم الشايع', email: 'lialshaya@pnu.edu.sa', office: '2.505.42' },
  { name: 'مرام مشعل محمد الشبلان', email: 'mmalshablan@pnu.edu.sa', office: '2.505.15' },
  { name: 'مها عبد الغفار قارة', email: 'maqarh@pnu.edu.sa', office: '2.505.27' },
  { name: 'ياسمين سالم البراك', email: 'ysalbarrak@pnu.edu.sa', office: '2.505.21' },
  { name: 'إيمان مشبب ملداح', email: 'emmmeldah@pnu.edu.sa', office: '2.505.40' },
  { name: 'ساره الزكري', email: 'saalzakari@pnu.edu.sa', office: '2.505.17' },
  { name: 'ريهام السماري', email: 'raalsmari@pnu.edu.sa', office: '2.505.41' },
  { name: 'شذى البكري', email: 'SAAlbakri@pnu.edu.sa', office: '2.501.02' },
  { name: 'رهف العلياني', email: 'RHAlalyani@pnu.edu.sa', office: '2.501.02' },
  { name: 'هديل الدوسري', email: 'hmalateeq@pnu.edu.sa', office: '2.501.07' }
];

export const GENERAL_FAQ = [
  {
    keywords: ['مكينة', 'طباعة', 'طباعه', 'مكينة طباعة', 'مكينة طباعه'],
    answer: 'أقرب مكينة طباعة: كلية A4.'
  },
  {
    keywords: ['أعضاء القسم', 'علوم الحاسبات', 'أعضاء قسم علوم الحاسبات', 'قسم علوم الحاسبات'],
    answer: 'متوفرة قائمة أعضاء القسم ويمكنك البحث بالاسم في بحث الدكاترة.'
  }
];

// ── Section display helper ────────────────────────────────────────────────────
// استخدم هذه الدالة في كل مكان يعرض اسم الشعبة لضمان التوحيد
export const formatSectionLabel = (section: { sectionNumber: string; crn: string }): string => {
  if (section.sectionNumber) return `شعبة ${section.sectionNumber}`;
  return `CRN: ${section.crn}`;
};
