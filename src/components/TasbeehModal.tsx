import React, { useEffect, useRef, useState } from 'react';
import { X, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface DhikrItem {
  id: string;
  arabic: string;
  ml: string;
  en: string;
  defaultTarget: number;
}

const DHIKR_ITEMS: DhikrItem[] = [
  {
    id: 'salawat-short',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
    ml: 'സ്വലാത്ത്',
    en: 'Salawat',
    defaultTarget: 100,
  },
  {
    id: 'ya-rabbi-salli',
    arabic: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدٍ وَآلِهِ وَسَلِّمْ',
    ml: 'യാ റബ്ബി സ്വല്ലി',
    en: 'Ya Rabbi Salli',
    defaultTarget: 33,
  },
  {
    id: 'subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ',
    ml: 'സുബ്ഹാനല്ലാഹ്',
    en: 'SubhanAllah',
    defaultTarget: 33,
  },
  {
    id: 'alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    ml: 'അൽഹംദുലില്ലാഹ്',
    en: 'Alhamdulillah',
    defaultTarget: 33,
  },
  {
    id: 'allahuakbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    ml: 'അല്ലാഹു അക്ബർ',
    en: 'Allahu Akbar',
    defaultTarget: 34,
  },
  {
    id: 'istighfar',
    arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
    ml: 'ഇസ്തിഗ്‌ഫാർ',
    en: 'Istighfar',
    defaultTarget: 100,
  },
];

const TARGET_OPTIONS = [33, 99, 100, 1000];
const STORAGE_KEY = 'madh_tasbeeh_state_v1';

interface SavedTasbeeh {
  selectedId: string;
  count: number;
  target: number;
  lifetimeTotal: number;
  todayTotal: number;
  todayDate: string;
  soundEnabled: boolean;
}

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

interface TasbeehModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEnglish: boolean;
}

export const TasbeehModal: React.FC<TasbeehModalProps> = ({ isOpen, onClose, isEnglish }) => {
  const [state, setState] = useState<SavedTasbeeh>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedTasbeeh;
        const today = getTodayStr();
        return {
          ...parsed,
          todayTotal: parsed.todayDate === today ? parsed.todayTotal : 0,
          todayDate: today,
        };
      }
    } catch {}
    return {
      selectedId: DHIKR_ITEMS[0].id,
      count: 0,
      target: 100,
      lifetimeTotal: 0,
      todayTotal: 0,
      todayDate: getTodayStr(),
      soundEnabled: false,
    };
  });

  const [pulse, setPulse] = useState(false);
  const clickCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  if (!isOpen) return null;

  const activeDhikr = DHIKR_ITEMS.find((d) => d.id === state.selectedId) || DHIKR_ITEMS[0];
  const progress = state.target > 0 ? Math.min(1, state.count / state.target) : 0;
  const radius = 88;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);
  const isCompleted = state.count >= state.target;

  const playSoftBeadClick = () => {
    if (!state.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!clickCtxRef.current) clickCtxRef.current = new AudioCtx();
      const ctx = clickCtxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.045);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.055);
    } catch {}
  };

  const handleTap = () => {
    const today = getTodayStr();
    setState((prev) => ({
      ...prev,
      count: prev.count + 1,
      todayTotal: (prev.todayDate === today ? prev.todayTotal : 0) + 1,
      todayDate: today,
      lifetimeTotal: prev.lifetimeTotal + 1,
    }));
    setPulse(true);
    window.setTimeout(() => setPulse(false), 160);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(14);
      } catch {}
    }
    playSoftBeadClick();
  };

  const handleReset = () => {
    setState((prev) => ({ ...prev, count: 0 }));
  };

  const handleSelectDhikr = (item: DhikrItem) => {
    setState((prev) => ({
      ...prev,
      selectedId: item.id,
      count: 0,
      target: item.defaultTarget,
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isEnglish ? 'Salawat Tasbeeh Counter' : 'സ്വലാത്ത് തസ്ബീഹ്'}
    >
      <div
        className="w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden animate-modal-enter"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 py-5 border-b flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-muted)' }}
        >
          <div>
            <h2 className="font-display text-2xl font-semibold">
              {isEnglish ? 'Salawat Tasbeeh' : 'സ്വലാത്ത് തസ്ബീഹ്'}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {isEnglish
                ? `Today: ${state.todayTotal} · Total: ${state.lifetimeTotal}`
                : `ഇന്ന്: ${state.todayTotal} · ആകെ: ${state.lifetimeTotal}`}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
              aria-label={state.soundEnabled ? 'Disable bead click sound' : 'Enable bead click sound'}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              style={{ color: state.soundEnabled ? 'var(--accent-primary)' : 'var(--text-muted)' }}
            >
              {state.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6 flex flex-col items-center">
          {/* Dhikr Selector Chips */}
          <div className="w-full flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {DHIKR_ITEMS.map((item) => {
              const active = item.id === activeDhikr.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectDhikr(item)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-muted)',
                    color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {isEnglish ? item.en : item.ml}
                </button>
              );
            })}
          </div>

          {/* Arabic Calligraphy */}
          <p
            className="font-arabic text-2xl sm:text-3xl text-center leading-relaxed px-2"
            dir="rtl"
            style={{ color: 'var(--accent-primary)' }}
          >
            {activeDhikr.arabic}
          </p>

          {/* Tactile Brass Ring Tap Counter */}
          <button
            type="button"
            onClick={handleTap}
            className={`relative w-52 h-52 rounded-full flex items-center justify-center cursor-pointer select-none transition-transform duration-150 active:scale-[0.96] ${
              pulse ? 'scale-[1.03]' : ''
            }`}
            aria-label={isEnglish ? 'Increment Tasbeeh counter' : 'എണ്ണം കൂട്ടുക'}
          >
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 200 200">
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="var(--border-muted)"
                strokeWidth="6"
              />
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-200"
              />
            </svg>

            <div
              className="w-40 h-40 rounded-full border flex flex-col items-center justify-center shadow-inner"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: isCompleted ? 'var(--accent-primary)' : 'var(--border-subtle)',
              }}
            >
              <span className="font-mono-num text-5xl font-semibold tracking-tight">
                {state.count}
              </span>
              <span className="font-mono-num text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                / {state.target}
              </span>
            </div>
          </button>

          {/* Target Selector & Reset */}
          <div className="w-full flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1.5">
              {TARGET_OPTIONS.map((t) => {
                const active = state.target === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, target: t }))}
                    className="font-mono-num text-xs px-3 py-1.5 rounded-full border transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                      borderColor: active ? 'var(--accent-primary)' : 'var(--border-muted)',
                      color: active ? 'var(--accent-ink)' : 'var(--text-secondary)',
                    }}
                  >
                    {t}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              style={{
                borderColor: 'var(--border-muted)',
                color: 'var(--text-secondary)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isEnglish ? 'Reset' : 'പൂജ്യം'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
