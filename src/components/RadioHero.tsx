import React from 'react';
import { Song, LivePresenceStats } from '../types';
import { ThemeId } from '../types/theme';
import {
  Play,
  Pause,
  SkipForward,
  BookOpen,
  Share2
} from 'lucide-react';
import { AudioVisualizer } from './AudioVisualizer';
import heroMadinahImg from '../assets/images/hero_madinah_twilight_1797680076338.jpg';
import studioEmblemImg from '../assets/images/studio_emblem_art_1797680075123.jpg';

interface RadioHeroProps {
  currentSong: Song | null;
  isPlaying: boolean;
  isRadioMode: boolean;
  isAudioLoading?: boolean;
  livePresenceStats?: LivePresenceStats;
  onTogglePlay: () => void;
  onPlayRadio: () => void;
  onNextSong: () => void;
  onOpenLyrics: () => void;
  onOpenLiveCommunity?: () => void;
  isEnglish: boolean;
  nextSongTitle: string;
  onOpenAdminManager?: () => void;
  onOpenShare?: () => void;
  onOpenSchedule?: () => void;
  onOpenSongRequest?: () => void;
  onOpenPlaylistManager?: () => void;
  currentTheme?: ThemeId;
}

export const RadioHero: React.FC<RadioHeroProps> = ({
  currentSong,
  isPlaying,
  isAudioLoading = false,
  onTogglePlay,
  onNextSong,
  onOpenLyrics,
  isEnglish,
  nextSongTitle,
  onOpenShare
}) => {
  const headlineTitle = currentSong
    ? (isEnglish ? currentSong.titleEn : currentSong.titleMl)
    : (isEnglish ? 'Sacred Madh Radio' : 'തിരുനബി മദ്ഹ് റേഡിയോ');

  const artistSubtitle = currentSong
    ? (isEnglish ? currentSong.munshidEn : currentSong.munshid)
    : (isEnglish ? 'Al-Masjid an-Nabawi Devotional Stream' : 'നിരന്തര ആത്മീയ മദ്ഹ് സംപ്രേഷണം');

  return (
    <section
      id="listen-stage"
      className="relative overflow-hidden rounded-[28px] sm:rounded-[32px] border"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: '#070E0A'
      }}
    >
      {/* Full-bleed Architectural Twilight Backdrop */}
      <img
        src={heroMadinahImg}
        alt="Al-Masjid an-Nabawi inspired twilight marble courtyard and green dome"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
      />

      {/* Measured Contrast Scrims (guaranteed >= 4.5:1 foreground legibility) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'var(--scrim-hero)' }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'var(--scrim-hero-bottom)' }}
      />

      {/* Content Grid */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10 px-6 py-8 sm:px-10 sm:py-11 lg:px-14 lg:py-14">
        {/* Left Editorial Stage (7 cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          {/* Quiet Unboxed Editorial Kicker */}
          <div className="space-y-3">
            <p className="font-arabic text-base sm:text-lg text-[#E4CFA0] tracking-wide">
              الصَّلَاةُ وَالسَّلَامُ عَلَيْكَ يَا رَسُولَ اللهِ
            </p>
            <div className="flex items-center gap-2 text-xs text-[#C7D0C9] tracking-wide">
              <span>{isEnglish ? '24/7 Live Broadcast' : '24 മണിക്കൂർ തത്സമയ പ്രക്ഷേപണം'}</span>
              {currentSong && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{currentSong.durationFormatted}</span>
                </>
              )}
              {isPlaying && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#E4CFA0] font-medium">
                    {isEnglish ? 'Now Playing' : 'ഇപ്പോൾ കേൾക്കുന്നത്'}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Dominant Display Title */}
          <div className="space-y-3">
            <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] tracking-tight text-[#F7F4EC] text-balance max-w-2xl">
              {headlineTitle}
            </h1>
            <p className="text-sm sm:text-base text-[#CBD3CD] max-w-xl leading-relaxed">
              <span>{artistSubtitle}</span>
              {nextSongTitle && (
                <>
                  <span className="mx-2 text-[#C9A44C]" aria-hidden="true">·</span>
                  <span className="text-[#9FAEA3]">
                    {isEnglish ? 'Up next: ' : 'അടുത്തത്: '}
                    <span className="text-[#E5E0D5]">{nextSongTitle}</span>
                  </span>
                </>
              )}
            </p>
          </div>

          {/* Acoustic Live Waveform */}
          <div className="max-w-lg pt-1">
            <AudioVisualizer isPlaying={isPlaying} barCount={48} height={42} />
          </div>

          {/* Primary Action Row */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              id="btn-hero-music-play"
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-2.5 px-7 py-3 rounded-full text-sm font-semibold transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] cursor-pointer min-h-[46px] shadow-[0_12px_32px_rgba(0,0,0,0.4)]"
              style={{
                backgroundColor: '#C9A44C',
                color: '#09120D'
              }}
            >
              {isAudioLoading ? (
                <div className="w-4 h-4 border-2 border-[#09120D] border-t-transparent rounded-full animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current translate-x-0.5" />
              )}
              <span className="whitespace-nowrap">
                {isPlaying
                  ? (isEnglish ? 'Pause Stream' : 'നിർത്തുക')
                  : (currentSong
                      ? (isEnglish ? 'Listen Live' : 'ഇപ്പോൾ കേൾക്കുക')
                      : (isEnglish ? 'Open Broadcast Studio' : 'ഗാനം ചേർക്കാൻ തുറക്കൂ'))}
              </span>
            </button>

            {currentSong && (
              <button
                id="btn-hero-next"
                type="button"
                onClick={onNextSong}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-medium text-[#F5F2EA] bg-white/10 hover:bg-white/16 border border-white/15 backdrop-blur-md transition-colors duration-150 cursor-pointer min-h-[46px]"
              >
                <SkipForward className="w-4 h-4" />
                <span className="whitespace-nowrap">{isEnglish ? 'Next' : 'അടുത്തത്'}</span>
              </button>
            )}

            <button
              id="btn-hero-lyrics"
              type="button"
              onClick={onOpenLyrics}
              disabled={!currentSong}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-medium text-[#F5F2EA] bg-white/10 hover:bg-white/16 disabled:opacity-45 disabled:cursor-not-allowed border border-white/15 backdrop-blur-md transition-colors duration-150 cursor-pointer min-h-[46px]"
            >
              <BookOpen className="w-4 h-4 text-[#DFC070]" />
              <span className="whitespace-nowrap">{isEnglish ? 'Lyrics' : 'വരികൾ'}</span>
            </button>

            {onOpenShare && (
              <button
                id="btn-hero-share"
                type="button"
                onClick={onOpenShare}
                className="inline-flex items-center justify-center w-[46px] h-[46px] rounded-full text-[#F5F2EA] bg-white/10 hover:bg-white/16 border border-white/15 backdrop-blur-md transition-colors duration-150 cursor-pointer"
                aria-label={isEnglish ? 'Share Radio' : 'ഷെയർ ചെയ്യുക'}
                title={isEnglish ? 'Share Radio' : 'ഷെയർ ചെയ്യുക'}
              >
                <Share2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right Sculpted Musical Note Medallion Showcase (5 cols) */}
        <div className="lg:col-span-5 flex items-center justify-center lg:justify-end">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause radio' : 'Play radio'}
            className="group relative w-56 h-56 sm:w-72 sm:h-72 lg:w-80 lg:h-80 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C9A44C] cursor-pointer"
          >
            {/* Soft Ambient Brass Halo when Playing */}
            <div
              className={`absolute -inset-4 rounded-full blur-2xl transition-opacity duration-500 pointer-events-none ${
                isPlaying ? 'opacity-65 animate-soft-aura' : 'opacity-20 group-hover:opacity-40'
              }`}
              style={{
                background: 'radial-gradient(circle, rgba(201,164,76,0.42) 0%, rgba(16,42,26,0) 70%)'
              }}
            />

            {/* Outer Precision Ring */}
            <div className="relative w-full h-full rounded-full p-2.5 border border-[#C9A44C]/35 bg-[#08120C]/65 backdrop-blur-sm shadow-[0_30px_80px_rgba(0,0,0,0.65)]">
              <div className="relative w-full h-full rounded-full overflow-hidden border border-[#C9A44C]/25">
                <img
                  src={studioEmblemImg}
                  alt="Sculpted antique brass musical note inlaid in dark emerald marble"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover transition-transform duration-700 ${
                    isPlaying ? 'animate-vinyl-slow' : 'animate-vinyl-paused group-hover:scale-[1.03]'
                  }`}
                />
                {/* Subtle Dark Rim Vignette for seamless circular blending */}
                <div
                  className="absolute inset-0 pointer-events-none rounded-full"
                  style={{
                    background: 'radial-gradient(circle, transparent 58%, rgba(6,12,9,0.55) 100%)'
                  }}
                />
              </div>

              {/* Minimal Center Hover Play/Pause Cue */}
              <div className="absolute inset-0 flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/25 pointer-events-none">
                <div className="w-14 h-14 rounded-full flex items-center justify-center bg-[#09120D]/80 border border-[#C9A44C]/60 text-[#E5CA78] backdrop-blur-md">
                  {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current translate-x-0.5" />}
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
};
