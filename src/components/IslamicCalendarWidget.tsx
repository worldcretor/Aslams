import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface IslamicCalendarWidgetProps {
  isEnglish?: boolean;
}

const HIJRI_MONTHS_ML = [
  'മുഹർറം', 'സഫർ', 'റബീഉൽ അവ്വൽ', 'റബീഉൽ ആഖിർ',
  'ജുമാദൽ ഊലാ', 'ജുമാദൽ ആഖിറ', 'റജബ്', 'ശഅ്ബാൻ',
  'റമദാൻ', 'ശവ്വാൽ', 'ദുൽഖഅ്ദ', 'ദുൽഹിജ്ജ'
];

const HIJRI_MONTHS_EN = [
  'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani",
  'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', "Sha'ban",
  'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah'
];

const WEEKDAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WEEKDAYS_ML = ['ഞായർ', 'തിങ്കൾ', 'ചൊവ്വ', 'ബുധൻ', 'വ്യാഴം', 'വെള്ളി', 'ശനി'];
const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const IslamicCalendarWidget: React.FC<IslamicCalendarWidgetProps> = ({ isEnglish = false }) => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());

  const [hijriOffset, setHijriOffset] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('madh_hijri_offset');
      return saved !== null ? parseInt(saved, 10) : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAdjustOffset = (delta: number) => {
    const next = Math.max(-2, Math.min(2, hijriOffset + delta));
    setHijriOffset(next);
    try {
      localStorage.setItem('madh_hijri_offset', next.toString());
    } catch {}
  };

  const adjustedDate = new Date(currentDate.getTime() + hijriOffset * 86400000);

  const getHijriData = () => {
    try {
      const formatterAr = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      const arabicFull = formatterAr.format(adjustedDate);

      const formatterParts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric'
      });
      const parts = formatterParts.formatToParts(adjustedDate);
      let day = '1';
      let monthIndex = 0;
      let year = '1448';
      parts.forEach(p => {
        if (p.type === 'day') day = p.value;
        if (p.type === 'month') {
          const m = parseInt(p.value, 10);
          monthIndex = isNaN(m) ? 0 : Math.max(0, Math.min(11, m - 1));
        }
        if (p.type === 'year') year = p.value;
      });

      const dayIdx = currentDate.getDay();
      return {
        arabicFull,
        day,
        monthMl: HIJRI_MONTHS_ML[monthIndex] || 'ഹിജ്‌റ',
        monthEn: HIJRI_MONTHS_EN[monthIndex] || 'Hijri',
        year,
        weekdayAr: WEEKDAYS_AR[dayIdx],
        weekdayMl: WEEKDAYS_ML[dayIdx],
        weekdayEn: WEEKDAYS_EN[dayIdx]
      };
    } catch {
      return {
        arabicFull: '١٤٤٨ هـ',
        day: '1',
        monthMl: 'റബീഉൽ അവ്വൽ',
        monthEn: "Rabi' al-Awwal",
        year: '1448',
        weekdayAr: 'الجمعة',
        weekdayMl: 'വെള്ളി',
        weekdayEn: 'Friday'
      };
    }
  };

  const hijri = getHijriData();
  const timeStr = currentDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
  const gregorianStr = currentDate.toLocaleDateString(isEnglish ? 'en-US' : 'ml-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div
      className="rounded-3xl border p-6 space-y-5"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-muted)'
      }}
    >
      {/* Top Row: Label + Live Clock */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          {isEnglish ? 'Hijri Calendar' : 'ഹിജ്‌റ കലണ്ടർ'}
        </span>
        <span
          className="font-mono-num text-xs font-medium"
          style={{ color: 'var(--accent-primary)' }}
        >
          {timeStr}
        </span>
      </div>

      {/* Prominent Arabic & Local Hijri Date */}
      <div className="space-y-1.5">
        <p
          className="font-arabic text-xl sm:text-2xl leading-snug"
          style={{ color: 'var(--accent-primary)' }}
          dir="rtl"
        >
          {hijri.arabicFull}
        </p>
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span
            className="font-display text-4xl font-semibold tabular-nums leading-none"
            style={{ color: 'var(--text-primary)' }}
          >
            {hijri.day}
          </span>
          <span
            className="text-base font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            {isEnglish ? hijri.monthEn : hijri.monthMl}
          </span>
          <span
            className="font-mono-num text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            {hijri.year} AH
          </span>
        </div>
        <p className="text-xs pt-0.5" style={{ color: 'var(--text-secondary)' }}>
          <span>{isEnglish ? hijri.weekdayEn : `${hijri.weekdayMl}യാഴ്ച`}</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>{gregorianStr}</span>
        </p>
      </div>

      {/* Quiet Moon-Sighting Offset Adjustment */}
      <div
        className="pt-4 border-t flex items-center justify-between text-xs"
        style={{ borderColor: 'var(--border-muted)' }}
      >
        <span style={{ color: 'var(--text-muted)' }}>
          {isEnglish ? 'Moon sighting offset' : 'മാസപ്പിറവി ക്രമീകരണം'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleAdjustOffset(-1)}
            aria-label="Subtract one day"
            className="w-7 h-7 rounded-full border flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ borderColor: 'var(--border-muted)', color: 'var(--text-secondary)' }}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono-num text-xs w-7 text-center" style={{ color: 'var(--text-primary)' }}>
            {hijriOffset === 0 ? '0' : hijriOffset > 0 ? `+${hijriOffset}` : hijriOffset}
          </span>
          <button
            type="button"
            onClick={() => handleAdjustOffset(1)}
            aria-label="Add one day"
            className="w-7 h-7 rounded-full border flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ borderColor: 'var(--border-muted)', color: 'var(--text-secondary)' }}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
