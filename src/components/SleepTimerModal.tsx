import React from 'react';
import { X, Check, VolumeX } from 'lucide-react';

interface SleepTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeMinutes: number | null;
  onSetTimer: (minutes: number | null) => void;
  isEnglish: boolean;
}

export const SleepTimerModal: React.FC<SleepTimerModalProps> = ({
  isOpen,
  onClose,
  activeMinutes,
  onSetTimer,
  isEnglish
}) => {
  if (!isOpen) return null;

  const timerOptions = [
    { labelMl: '15 മിനിറ്റ്', labelEn: '15 minutes', value: 15 },
    { labelMl: '30 മിനിറ്റ്', labelEn: '30 minutes', value: 30 },
    { labelMl: '45 മിനിറ്റ്', labelEn: '45 minutes', value: 45 },
    { labelMl: '60 മിനിറ്റ്', labelEn: '60 minutes', value: 60 },
    { labelMl: '90 മിനിറ്റ്', labelEn: '90 minutes', value: 90 },
    { labelMl: 'നിലവിലെ ഗാനം തീരുമ്പോൾ', labelEn: 'End of current track', value: -1 }
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="animate-modal-enter relative w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-5 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border-muted)' }}
        >
          <div>
            <h3 className="font-display text-2xl font-semibold">
              {isEnglish ? 'Sleep Timer' : 'സ്ലീപ്പ് ടൈമർ'}
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              {isEnglish ? 'Pause playback automatically' : 'റേഡിയോ സ്വയം നിലയ്ക്കാൻ സമയം തിരഞ്ഞെടുക്കൂ'}
            </p>
          </div>
          <button
            id="btn-close-sleep-modal"
            type="button"
            onClick={onClose}
            aria-label="Close sleep timer"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 divide-y" style={{ borderColor: 'var(--border-muted)' }}>
          {timerOptions.map(opt => {
            const isSelected = activeMinutes === opt.value;
            return (
              <button
                key={opt.value}
                id={`btn-timer-opt-${opt.value}`}
                type="button"
                onClick={() => {
                  onSetTimer(opt.value);
                  onClose();
                }}
                className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-sm font-medium transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{
                  color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)',
                  backgroundColor: isSelected ? 'var(--accent-soft)' : 'transparent'
                }}
              >
                <span className="tabular-nums">{isEnglish ? opt.labelEn : opt.labelMl}</span>
                {isSelected && <Check className="w-4 h-4" />}
              </button>
            );
          })}

          {activeMinutes !== null && (
            <div className="pt-3 mt-2">
              <button
                id="btn-timer-opt-off"
                type="button"
                onClick={() => {
                  onSetTimer(null);
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-full border text-xs font-semibold transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ borderColor: 'var(--border-muted)', color: 'var(--text-secondary)' }}
              >
                <VolumeX className="w-3.5 h-3.5" />
                <span>{isEnglish ? 'Turn Off Timer' : 'ടൈമർ ഒഴിവാക്കുക'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
