import React, { useEffect, useState } from 'react';
import { Song } from '../types';
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  BookOpen,
  Sliders,
} from 'lucide-react';
import { AudioVisualizer } from './AudioVisualizer';
import heroMadinahImg from '../assets/images/hero_madinah_twilight_1797680076338.jpg';
import studioEmblemImg from '../assets/images/studio_emblem_art_1797680075123.jpg';

interface MajlisModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSong: Song | null;
  isPlaying: boolean;
  isAudioLoading?: boolean;
  currentTime: number;
  duration: number;
  isShuffle: boolean;
  repeatMode: 'off' | 'one' | 'all';
  isEnglish: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
  onOpenLyrics: () => void;
  onOpenAudioStudio: () => void;
}

function formatTime(secs: number): string {
  const safe = Math.max(0, Math.floor(secs || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const MajlisModeModal: React.FC<MajlisModeModalProps> = ({
  isOpen,
  onClose,
  currentSong,
  isPlaying,
  isAudioLoading = false,
  currentTime,
  duration,
  isShuffle,
  repeatMode,
  isEnglish,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleShuffle,
  onToggleRepeat,
  onOpenLyrics,
  onOpenAudioStudio,
}) => {
  const [clockText, setClockText] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
      );
    };
    updateClock();
    const timer = window.setInterval(updateClock, 10000);
    return () => window.clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const lyrics = currentSong?.lyrics || [];
  const activeLyric =
    lyrics.length > 0 && duration > 0
      ? lyrics[Math.min(lyrics.length - 1, Math.floor((currentTime / duration) * lyrics.length))]
      : null;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col justify-between overflow-hidden bg-[#040906] text-[#F5F2EA]"
      role="dialog"
      aria-modal="true"
      aria-label={isEnglish ? 'Majlis & Car Sanctuary Mode' : 'മജ്‌ലിസ് / കാർ മോഡ്'}
    >
      {/* Atmospheric Full-Bleed Twilight Backdrop */}
      <img
        src={heroMadinahImg}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-30 scale-105 pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(11,26,18,0.45) 0%, rgba(4,9,6,0.92) 75%)',
        }}
      />

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5">
        <div className="flex items-center gap-3">
          <span className="font-display text-xl sm:text-2xl font-semibold text-[#F7F4EC]">
            Madh Madeena
          </span>
          <span className="hidden sm:inline text-xs text-[#C9A44C]/80">·</span>
          <span className="hidden sm:inline text-xs text-[#B9C5BC]">
            {isEnglish ? 'Majlis Sanctuary Mode' : 'മജ്‌ലിസ് / കാർ മോഡ്'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-num text-sm sm:text-base text-[#E4CFA0]">{clockText}</span>
          <button
            type="button"
            onClick={onOpenAudioStudio}
            aria-label={isEnglish ? 'Audio Studio EQ' : 'ഓഡിയോ സ്റ്റുഡിയോ EQ'}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/18 border border-white/15 transition-colors cursor-pointer"
          >
            <Sliders className="w-4 h-4 text-[#E4CFA0]" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEnglish ? 'Exit Sanctuary Mode' : 'പുറത്തുകടക്കുക'}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/18 border border-white/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Center Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 sm:px-12 text-center gap-6 sm:gap-8">
        <p className="font-arabic text-lg sm:text-2xl text-[#E4CFA0]/90" dir="rtl">
          الصَّلَاةُ وَالسَّلَامُ عَلَيْكَ يَا رَسُولَ اللهِ
        </p>

        {/* Large Rotating Brass Musical Note Medallion */}
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="relative w-44 h-44 sm:w-64 sm:h-64 rounded-full p-2.5 border border-[#C9A44C]/40 bg-[#07110B]/70 shadow-[0_32px_90px_rgba(0,0,0,0.75)] cursor-pointer"
        >
          <div
            className={`absolute -inset-6 rounded-full blur-3xl pointer-events-none transition-opacity duration-500 ${
              isPlaying ? 'opacity-65 animate-soft-aura' : 'opacity-15'
            }`}
            style={{
              background: 'radial-gradient(circle, rgba(201,164,76,0.45) 0%, transparent 70%)',
            }}
          />
          <div className="relative w-full h-full rounded-full overflow-hidden border border-[#C9A44C]/25">
            <img
              src={studioEmblemImg}
              alt=""
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${
                isPlaying ? 'animate-vinyl-slow' : 'animate-vinyl-paused'
              }`}
            />
          </div>
        </button>

        {/* Track Title & Active Lyric Preview */}
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#F7F4EC] leading-tight">
            {currentSong
              ? (isEnglish ? currentSong.titleEn : currentSong.titleMl)
              : (isEnglish ? 'Madh Madeena Radio' : 'മദ്ഹ് മദീന റേഡിയോ')}
          </h2>
          <p className="text-sm sm:text-lg text-[#BAC6BD]">
            {currentSong
              ? (isEnglish ? currentSong.munshidEn : currentSong.munshid)
              : (isEnglish ? '24/7 Devotional Broadcast' : '24/7 തത്സമയ സംപ്രേഷണം')}
          </p>
          {activeLyric && (
            <p className="pt-2 text-sm sm:text-base font-manjari text-[#E4CFA0]/85 max-w-xl mx-auto">
              {isEnglish ? activeLyric.en : activeLyric.ml}
            </p>
          )}
        </div>

        {/* Waveform */}
        <div className="w-full max-w-md">
          <AudioVisualizer isPlaying={isPlaying} barCount={44} height={36} />
        </div>
      </main>

      {/* Bottom Oversized Car-Friendly Transport Dock */}
      <footer className="relative z-10 px-6 sm:px-12 pb-8 sm:pb-10 pt-2 space-y-5 max-w-3xl w-full mx-auto">
        {/* Scrub Rail */}
        <div className="space-y-2">
          <div className="relative h-1.5 rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#C9A44C] transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={Math.min(currentTime, duration || 100)}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              aria-label="Seek"
              className="studio-range absolute -top-2.5 left-0 w-full h-7 opacity-0 hover:opacity-100 active:opacity-100 touch-none"
            />
          </div>
          <div className="flex items-center justify-between font-mono-num text-xs text-[#AEB9B1]">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Transport Buttons */}
        <div className="flex items-center justify-between sm:justify-center sm:gap-8">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label="Shuffle"
            className="w-12 h-12 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
            style={{ color: isShuffle ? '#C9A44C' : '#9AA89D' }}
          >
            <Shuffle className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous"
            className="w-14 h-14 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/18 border border-white/10 transition-colors cursor-pointer"
          >
            <SkipBack className="w-6 h-6 fill-current" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-20 h-20 rounded-full flex items-center justify-center bg-[#C9A44C] text-[#09120D] shadow-[0_14px_40px_rgba(201,164,76,0.35)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            {isAudioLoading ? (
              <div className="w-6 h-6 border-2 border-[#09120D] border-t-transparent rounded-full animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-8 h-8 fill-current" />
            ) : (
              <Play className="w-8 h-8 fill-current translate-x-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Next"
            className="w-14 h-14 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/18 border border-white/10 transition-colors cursor-pointer"
          >
            <SkipForward className="w-6 h-6 fill-current" />
          </button>

          <button
            type="button"
            onClick={onToggleRepeat}
            aria-label="Repeat"
            className="relative w-12 h-12 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
            style={{ color: repeatMode !== 'off' ? '#C9A44C' : '#9AA89D' }}
          >
            <Repeat className="w-5 h-5" />
            {repeatMode === 'one' && (
              <span className="absolute top-2 right-2 text-[9px] font-mono-num font-bold">1</span>
            )}
          </button>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onOpenLyrics}
            disabled={!currentSong}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-medium bg-white/10 hover:bg-white/16 border border-white/15 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#DFC070]" />
            <span>{isEnglish ? 'Full Lyrics & Meaning' : 'പൂർണ്ണ വരികളും ആശയവും'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
