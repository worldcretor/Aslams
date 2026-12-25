import React from 'react';
import { LivePresenceStats } from '../types';
import { X, Share2 } from 'lucide-react';

interface LiveCommunityModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: LivePresenceStats;
  currentSongTitle?: string;
  isEnglish: boolean;
  isNightMode: boolean;
  onOpenShare: () => void;
}

export const LiveCommunityModal: React.FC<LiveCommunityModalProps> = ({
  isOpen,
  onClose,
  stats,
  currentSongTitle,
  isEnglish,
  onOpenShare
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        id="live-community-modal"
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
              {isEnglish ? 'Listeners Worldwide' : 'തത്സമയ ശ്രോതാക്കൾ'}
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              {isEnglish ? 'Connected to the 24/7 stream' : 'ഈ നിമിഷം ആപ്പിൽ ശ്രവിക്കുന്നവർ'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-6 py-2">
            <div className="space-y-1">
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isEnglish ? 'Active now' : 'ഇപ്പോൾ സജീവം'}
              </span>
              <p
                className="font-display text-5xl font-semibold tabular-nums leading-none"
                style={{ color: 'var(--accent-primary)' }}
              >
                {stats.activeListenersCount}
              </p>
            </div>
            <div
              className="space-y-1 pl-6 border-l"
              style={{ borderColor: 'var(--border-muted)' }}
            >
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isEnglish ? 'Total sessions' : 'ആകെ സന്ദർശനങ്ങൾ'}
              </span>
              <p
                className="font-display text-5xl font-semibold tabular-nums leading-none"
                style={{ color: 'var(--text-primary)' }}
              >
                {stats.totalVisitsCount}
              </p>
            </div>
          </div>

          {currentSongTitle && (
            <div
              className="pt-4 border-t space-y-1"
              style={{ borderColor: 'var(--border-muted)' }}
            >
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isEnglish ? 'Now playing' : 'ഇപ്പോൾ സംപ്രേഷണം ചെയ്യുന്നത്'}
              </span>
              <p className="text-sm font-semibold truncate">{currentSongTitle}</p>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenShare();
            }}
            className="w-full h-11 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-ink)'
            }}
          >
            <Share2 className="w-4 h-4" />
            <span>{isEnglish ? 'Invite Friends' : 'സുഹൃത്തുക്കളെ ക്ഷണിക്കൂ'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
