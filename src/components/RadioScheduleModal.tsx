import React from 'react';
import { RADIO_SCHEDULE } from '../data/madhSongsData';
import { X } from 'lucide-react';

interface RadioScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEnglish: boolean;
}

export const RadioScheduleModal: React.FC<RadioScheduleModalProps> = ({
  isOpen,
  onClose,
  isEnglish
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="animate-modal-enter relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden"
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
              {isEnglish ? 'Broadcast Schedule' : 'പ്രക്ഷേപണ സമയക്രമം'}
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              {isEnglish ? 'Daily 24-hour continuous programme' : '24 മണിക്കൂർ തുടർ പ്രക്ഷേപണ പട്ടിക'}
            </p>
          </div>
          <button
            id="btn-close-schedule-modal"
            type="button"
            onClick={onClose}
            aria-label="Close schedule"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y" style={{ borderColor: 'var(--border-muted)' }}>
          {RADIO_SCHEDULE.map((slot, index) => (
            <div
              key={slot.id}
              className="px-6 py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-baseline"
              style={{ borderColor: 'var(--border-muted)' }}
            >
              <div className="sm:col-span-4 font-mono-num text-xs font-medium" style={{ color: 'var(--accent-primary)' }}>
                <span className="opacity-50 mr-2">{String(index + 1).padStart(2, '0')}</span>
                {slot.timeSlot}
              </div>
              <div className="sm:col-span-8 space-y-1">
                <h4 className="text-sm sm:text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {isEnglish ? slot.titleEn : slot.titleMl}
                </h4>
                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {slot.descriptionMl}
                </p>
                <p className="text-xs pt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {slot.hostMl}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
