import React from 'react';
import { Download, Share2 } from 'lucide-react';
import { LivePresenceStats } from '../types';
import { ThemeId } from '../types/theme';

interface HeaderProps {
  onOpenSchedule: () => void;
  onOpenSleepTimer: () => void;
  onOpenAdminManager?: () => void;
  onOpenSongRequest?: () => void;
  onOpenShare?: () => void;
  onOpenPlaylistManager?: () => void;
  onOpenInstall?: () => void;
  onOpenLiveCommunity?: () => void;
  onOpenThemeSelector?: () => void;
  currentTheme?: ThemeId;
  livePresenceStats?: LivePresenceStats;
  customSongCount?: number;
  sleepTimerRemaining: number | null;
  isEnglish: boolean;
  onToggleLanguage: () => void;
  isRadioMode: boolean;
  onToggleRadioMode: () => void;
  isNightMode: boolean;
  onToggleNightMode: () => void;
  isAppStandalone?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSchedule,
  onOpenShare,
  onOpenPlaylistManager,
  onOpenInstall,
  isEnglish,
  isAppStandalone = false
}) => {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className="sticky top-0 z-40 w-full backdrop-blur-xl transition-colors duration-200 border-b"
      style={{
        backgroundColor: 'var(--bg-glass)',
        borderColor: 'var(--border-muted)'
      }}
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#listen"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-xl sm:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0 transition-opacity hover:opacity-85"
          style={{ color: 'var(--text-primary)' }}
        >
          Madh Madeena
        </a>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          <button
            type="button"
            onClick={() => scrollToSection('listen-stage')}
            className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--accent-primary)] cursor-pointer"
          >
            {isEnglish ? 'Listen' : 'ശ്രവിക്കുക'}
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('song-library')}
            className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--accent-primary)] cursor-pointer"
          >
            {isEnglish ? 'Library' : 'ഗാനങ്ങൾ'}
          </button>
          <button
            type="button"
            onClick={onOpenSchedule}
            className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--accent-primary)] cursor-pointer"
          >
            {isEnglish ? 'Schedule' : 'സമയക്രമം'}
          </button>
          {onOpenPlaylistManager && (
            <button
              type="button"
              onClick={onOpenPlaylistManager}
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--accent-primary)] cursor-pointer"
            >
              {isEnglish ? 'Playlists' : 'പ്ലേലിസ്റ്റ്'}
            </button>
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {!isAppStandalone && onOpenInstall ? (
            <button
              id="btn-header-install-app"
              type="button"
              onClick={onOpenInstall}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-transform duration-150 hover:opacity-90 active:scale-[0.98] cursor-pointer min-h-[38px]"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-ink)'
              }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isEnglish ? 'Install App' : 'ആപ്പ് ഇൻസ്റ്റാൾ'}</span>
            </button>
          ) : onOpenShare ? (
            <button
              id="btn-header-share"
              type="button"
              onClick={onOpenShare}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-transform duration-150 hover:opacity-90 active:scale-[0.98] cursor-pointer min-h-[38px]"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-ink)'
              }}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isEnglish ? 'Share' : 'ഷെയർ'}</span>
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
};
