import React, { useState } from 'react';
import { Song } from '../types';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Shuffle,
  Repeat,
  BookOpen,
  Moon,
  Share2
} from 'lucide-react';
import studioEmblemImg from '../assets/images/studio_emblem_art_1797680075123.jpg';

interface PlayerBarProps {
  currentSong: Song | null;
  isPlaying: boolean;
  isRadioMode: boolean;
  isAudioLoading?: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  repeatMode: 'off' | 'one' | 'all';
  isShuffle: boolean;
  sleepTimerRemaining: number | null;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
  onChangePlaybackRate: (rate: number) => void;
  onOpenLyrics: () => void;
  onOpenSleepTimer: () => void;
  onToggleRadioMode: () => void;
  onOpenShare?: () => void;
  isEnglish: boolean;
  isNightMode?: boolean;
}

const SPEED_STEPS = [0.75, 1.0, 1.15, 1.25, 1.5];

export const PlayerBar: React.FC<PlayerBarProps> = ({
  currentSong,
  isPlaying,
  isAudioLoading = false,
  currentTime,
  duration,
  volume,
  isMuted,
  playbackRate,
  repeatMode,
  isShuffle,
  sleepTimerRemaining,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onToggleRepeat,
  onChangePlaybackRate,
  onOpenLyrics,
  onOpenSleepTimer,
  onOpenShare,
  isEnglish
}) => {
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);

  const formatTime = (secs: number) => {
    const safe = Math.max(0, Math.floor(secs || 0));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <footer
      aria-label="Audio Player Controls"
      className="fixed bottom-0 left-0 right-0 z-40 backdrop-blur-2xl border-t transition-colors duration-200 pb-[env(safe-area-inset-bottom)]"
      style={{
        backgroundColor: 'var(--bg-glass)',
        borderColor: 'var(--border-muted)'
      }}
    >
      {/* Top Edge Hairline Scrubbing Rail */}
      <div className="relative w-full h-[3px] group cursor-pointer" style={{ backgroundColor: 'var(--border-muted)' }}>
        <div
          className="absolute inset-y-0 left-0 pointer-events-none transition-[width] duration-150"
          style={{
            width: `${progressPercent}%`,
            backgroundColor: 'var(--accent-primary)'
          }}
        />
        <input
          id="slider-playback-seek"
          type="range"
          min={0}
          max={duration || 100}
          step={0.5}
          value={Math.min(currentTime, duration || 100)}
          onChange={(e) => onSeek(parseFloat(e.target.value))}
          aria-label="Seek audio position"
          className="studio-range absolute -top-3 left-0 w-full h-7 touch-none opacity-60 sm:opacity-0 sm:group-hover:opacity-100 active:opacity-100 focus-visible:opacity-100 transition-opacity"
        />
      </div>

      {/* Main Console Row */}
      <div className="max-w-[1400px] mx-auto px-3 sm:px-8 h-16 sm:h-[76px] grid grid-cols-12 items-center gap-2 sm:gap-4">
        {/* Left: Artwork Medallion + Track Metadata (5 cols mobile, 4 cols desktop) */}
        <div className="col-span-6 md:col-span-4 flex items-center gap-3 min-w-0">
          <div
            className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden shrink-0 border"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <img
              src={studioEmblemImg}
              alt=""
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${isPlaying ? 'animate-vinyl-slow' : 'animate-vinyl-paused'}`}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <p
                className="text-xs sm:text-sm font-semibold truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                {currentSong
                  ? (isEnglish ? currentSong.titleEn : currentSong.titleMl)
                  : (isEnglish ? 'Madh Madeena Radio' : 'മദ്ഹ് മദീന റേഡിയോ')}
              </p>
              {isPlaying && (
                <div className="hidden sm:flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
                  <span className="w-[2px] h-full rounded-full animate-eq-1" style={{ backgroundColor: 'var(--accent-primary)' }} />
                  <span className="w-[2px] h-full rounded-full animate-eq-2" style={{ backgroundColor: 'var(--accent-primary)' }} />
                  <span className="w-[2px] h-full rounded-full animate-eq-3" style={{ backgroundColor: 'var(--accent-primary)' }} />
                </div>
              )}
            </div>
            <p
              className="text-[11px] sm:text-xs truncate"
              style={{ color: 'var(--text-muted)' }}
            >
              {currentSong
                ? (isEnglish ? currentSong.munshidEn : currentSong.munshid)
                : (isEnglish ? '24/7 Devotional Stream' : '24/7 തത്സമയ സംപ്രേഷണം')}
            </p>
            {currentSong && (
              <p
                className="md:hidden text-[10px] font-mono-num mt-0.5"
                style={{ color: 'var(--text-muted)' }}
              >
                {formatTime(currentTime)} / {formatTime(duration)}
              </p>
            )}
          </div>
        </div>

        {/* Center: Precision Transport Controls (4 cols mobile, 4 cols desktop) */}
        <div className="col-span-6 md:col-span-4 flex flex-col items-end md:items-center justify-center gap-1">
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              id="btn-player-shuffle"
              type="button"
              onClick={onToggleShuffle}
              aria-label={isEnglish ? 'Toggle shuffle' : 'ഷഫിൾ'}
              className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center transition-colors hover:bg-white/10 cursor-pointer"
              style={{ color: isShuffle ? 'var(--accent-primary)' : 'var(--text-muted)' }}
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              id="btn-player-prev"
              type="button"
              onClick={onPrev}
              aria-label={isEnglish ? 'Previous track' : 'മുമ്പത്തെ ഗാനം'}
              className="w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors hover:bg-white/10 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>

            <button
              id="btn-player-play-pause"
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-11 h-11 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer shadow-lg"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-ink)'
              }}
            >
              {isAudioLoading ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current translate-x-0.5" />
              )}
            </button>

            <button
              id="btn-player-next"
              type="button"
              onClick={onNext}
              aria-label={isEnglish ? 'Next track' : 'അടുത്ത ഗാനം'}
              className="w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors hover:bg-white/10 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>

            <button
              id="btn-player-repeat"
              type="button"
              onClick={onToggleRepeat}
              aria-label={isEnglish ? 'Toggle repeat' : 'റിപ്പീറ്റ്'}
              className="hidden sm:flex relative w-9 h-9 rounded-full items-center justify-center transition-colors hover:bg-white/10 cursor-pointer"
              style={{ color: repeatMode !== 'off' ? 'var(--accent-primary)' : 'var(--text-muted)' }}
            >
              <Repeat className="w-4 h-4" />
              {repeatMode === 'one' && (
                <span className="absolute top-1 right-1 text-[8px] font-mono-num font-bold leading-none">
                  1
                </span>
              )}
            </button>
          </div>

          <div
            className="hidden md:flex items-center gap-2 text-[11px] font-mono-num"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>{formatTime(currentTime)}</span>
            <span aria-hidden="true">/</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: Auxiliary Studio Controls (Desktop) */}
        <div className="hidden md:flex md:col-span-4 items-center justify-end gap-2">
          {/* Speed selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSpeedMenu(!showSpeedMenu)}
              className="px-2.5 h-8 rounded-full font-mono-num text-[11px] border transition-colors cursor-pointer"
              style={{
                borderColor: 'var(--border-muted)',
                color: playbackRate !== 1 ? 'var(--accent-primary)' : 'var(--text-secondary)',
                backgroundColor: 'var(--bg-elevated)'
              }}
              title={isEnglish ? 'Playback speed' : 'വേഗത'}
            >
              {playbackRate.toFixed(playbackRate === 1 || playbackRate === 1.5 ? 1 : 2)}×
            </button>
            {showSpeedMenu && (
              <div
                className="absolute bottom-11 right-0 p-1.5 rounded-2xl border shadow-2xl flex flex-col min-w-[84px]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)'
                }}
              >
                {SPEED_STEPS.map(rate => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => {
                      onChangePlaybackRate(rate);
                      setShowSpeedMenu(false);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-mono-num text-left transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                    style={{
                      color: playbackRate === rate ? 'var(--accent-primary)' : 'var(--text-secondary)'
                    }}
                  >
                    {rate}×
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            id="btn-player-lyrics"
            type="button"
            onClick={onOpenLyrics}
            disabled={!currentSong}
            aria-label={isEnglish ? 'Lyrics' : 'വരികൾ'}
            title={isEnglish ? 'Lyrics' : 'വരികൾ'}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <BookOpen className="w-4 h-4" />
          </button>

          <button
            id="btn-player-sleep"
            type="button"
            onClick={onOpenSleepTimer}
            aria-label={isEnglish ? 'Sleep timer' : 'സ്ലീപ്പ് ടൈമർ'}
            title={isEnglish ? 'Sleep timer' : 'സ്ലീപ്പ് ടൈമർ'}
            className="relative w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-white/10 cursor-pointer"
            style={{ color: sleepTimerRemaining !== null ? 'var(--accent-primary)' : 'var(--text-secondary)' }}
          >
            <Moon className="w-4 h-4" />
            {sleepTimerRemaining !== null && (
              <span className="absolute -top-0.5 -right-0.5 font-mono-num text-[9px] font-semibold">
                {sleepTimerRemaining}m
              </span>
            )}
          </button>

          {onOpenShare && (
            <button
              id="btn-player-share"
              type="button"
              onClick={onOpenShare}
              aria-label={isEnglish ? 'Share' : 'ഷെയർ'}
              title={isEnglish ? 'Share' : 'ഷെയർ'}
              className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-white/10 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Share2 className="w-4 h-4" />
            </button>
          )}

          {/* Volume Control */}
          <div className="flex items-center gap-1.5 pl-2 border-l" style={{ borderColor: 'var(--border-muted)' }}>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:bg-white/10 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <div className="relative w-20 flex items-center">
              <div className="absolute inset-x-0 h-[3px] rounded-full" style={{ backgroundColor: 'var(--border-muted)' }}>
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(isMuted ? 0 : volume) * 100}%`,
                    backgroundColor: 'var(--accent-primary)'
                  }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                aria-label="Volume"
                className="studio-range relative z-10 w-full h-5"
              />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
