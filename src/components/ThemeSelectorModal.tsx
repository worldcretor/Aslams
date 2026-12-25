import React from 'react';
import { ThemeId, APP_THEMES } from '../types/theme';
import { X, Check } from 'lucide-react';

interface ThemeSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTheme: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
  isEnglish: boolean;
}

export const ThemeSelectorModal: React.FC<ThemeSelectorModalProps> = ({
  isOpen,
  onClose,
  currentTheme,
  onSelectTheme,
  isEnglish
}) => {
  if (!isOpen) return null;

  const themesList = Object.values(APP_THEMES);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="animate-modal-enter relative w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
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
            <h2 className="font-display text-2xl font-semibold">
              {isEnglish ? 'Appearance' : 'ഡിസൈൻ തീം'}
            </h2>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              {isEnglish ? 'Choose a palette for your listening sanctuary' : 'നിങ്ങളുടെ ഇഷ്ടത്തിനനുസരിച്ച് ആപ്പിന്റെ നിറം മാറ്റാം'}
            </p>
          </div>
          <button
            id="btn-close-theme-modal"
            type="button"
            onClick={onClose}
            aria-label="Close appearance modal"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-2.5">
          {themesList.map((theme) => {
            const isSelected = currentTheme === theme.id;
            return (
              <button
                key={theme.id}
                id={`theme-card-${theme.id}`}
                type="button"
                onClick={() => onSelectTheme(theme.id)}
                className="w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer flex items-center justify-between gap-4 hover:bg-[var(--bg-hover)]"
                style={{
                  borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-muted)',
                  backgroundColor: isSelected ? 'var(--accent-soft)' : 'transparent'
                }}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className="w-11 h-11 rounded-full border shrink-0 flex items-center justify-center shadow-inner"
                    style={{
                      backgroundColor: theme.previewColor,
                      borderColor: theme.accentColor
                    }}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: theme.accentColor }}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">
                      {isEnglish ? theme.nameEn : theme.nameMl}
                    </div>
                    <div className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {isEnglish ? theme.badgeEn : theme.badgeMl}
                    </div>
                  </div>
                </div>

                <div
                  className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0"
                  style={{
                    borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-muted)',
                    backgroundColor: isSelected ? 'var(--accent-primary)' : 'transparent',
                    color: isSelected ? 'var(--accent-ink)' : 'transparent'
                  }}
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
              </button>
            );
          })}
        </div>

        <div
          className="px-6 py-4 border-t flex items-center justify-between"
          style={{ borderColor: 'var(--border-muted)' }}
        >
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {isEnglish ? 'Saved automatically' : 'സ്വയം സേവ് ആകും'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-full text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-ink)'
            }}
          >
            {isEnglish ? 'Done' : 'ശരി'}
          </button>
        </div>
      </div>
    </div>
  );
};
