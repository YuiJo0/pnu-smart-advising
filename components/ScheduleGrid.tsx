
import React from 'react';
import { ScheduleItem } from '../types';

interface ScheduleGridProps {
  schedule: ScheduleItem[];
  onRemove: (crn: string) => void;
}

const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
const DAYS_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU'];
const HOURS = Array.from({ length: 11 }, (_, i) => i + 8); // 8 AM to 6 PM

const ScheduleGrid: React.FC<ScheduleGridProps> = ({ schedule, onRemove }) => {
  const sortedSchedule = [...schedule].sort((a, b) => {
    const getStart = (item: ScheduleItem) => {
      const m = item.meetings[0];
      const [h, min] = m.startTime.split(':').map(Number);
      return h * 60 + min;
    };
    return getStart(a) - getStart(b);
  });
  return (
    <div className="bg-white rounded-[2rem] shadow-inner border border-gray-100 overflow-hidden">
      <div className="grid grid-cols-6 border-b border-gray-100 bg-gray-50/50 backdrop-blur-sm">
        <div className="p-4 border-l border-gray-100 text-center font-black text-gray-400 text-[10px] uppercase">الوقت</div>
        {DAYS_AR.map((day) => (
          <div key={day} className="p-4 text-center font-black text-gray-800 text-sm">{day}</div>
        ))}
      </div>

      <div className="relative">
        {HOURS.map((hour) => (
          <div key={hour} className="grid grid-cols-6 border-b border-gray-50 h-24">
            <div className="p-2 border-l border-gray-50 text-[11px] font-black text-gray-400 text-center flex items-center justify-center bg-gray-50/10">
              {hour}:00
            </div>
            {DAYS_EN.map((day) => {
              const matchingMeetings = sortedSchedule.flatMap(item =>
                item.meetings
                  .filter(m => m.days.includes(day) && parseInt(m.startTime.split(':')[0]) === hour)
                  .map(m => ({ ...item, currentMeeting: m }))
              );

              return (
                <div key={`${day}-${hour}`} className="relative p-1 border-l border-gray-50 group transition-colors">
                  {matchingMeetings.map((match, idx) => (
                    <div
                      key={idx}
                      className="absolute inset-x-1 top-1 bottom-1 bg-[#6A1B9A]/5 border-r-4 border-[#6A1B9A] p-2 rounded-xl shadow-sm text-[9px] overflow-hidden leading-snug animate-in fade-in zoom-in-95 z-10 group/item hover:bg-[#6A1B9A]/10 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onRemove(match.crn)}
                        className="absolute top-1 left-1 w-5 h-5 bg-white rounded-full flex items-center justify-center text-red-500 shadow-md opacity-100 sm:opacity-0 sm:group-hover/item:opacity-100 transition-opacity hover:bg-red-50 font-black z-20"
                        title="حذف من الجدول"
                      >
                        ✕
                      </button>

                      {/* كود المادة */}
                      <div className="font-black text-[#6A1B9A] mb-0.5 truncate pr-4">
                        {match.courseCode}
                      </div>
                      {/* رقم الشعبة — المعلومة الجديدة */}
                      <div className="font-black text-[8px] text-white bg-[#6A1B9A] rounded px-1 py-0.5 w-fit mb-0.5">
                        {match.sectionNumber ? `شعبة ${match.sectionNumber}` : `CRN: ${match.crn}`}
                      </div>
                      {/* وقت البداية */}
                      <div className="text-[#6A1B9A] font-black mt-0.5 bg-white/80 rounded px-1 w-fit border border-purple-100">
                        {match.currentMeeting.startTime}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export default ScheduleGrid;


