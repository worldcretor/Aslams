import React, { useState, useMemo } from 'react';
import { Song, CategoryId } from '../types';
import { CATEGORIES } from '../data/madhSongsData';
import {
  Search,
  Play,
  Pause,
  Heart,
  BookOpen,
  ListPlus,
  Upload,
  Music2,
  X,
  Eye,
  Headphones
} from 'lucide-react';
import editorialQasidaImg from '../assets/images/editorial_qasida_book_1797680075850.jpg';
import acousticDafImg from '../assets/images/acoustic_daf_drum_1797680077684.jpg';

interface SongListProps {
  songs?: Song[];
  currentSong: Song | null;
  isPlaying: boolean;
  isAudioLoading?: boolean;
  onSelectSong: (song: Song) => void;
  onTogglePlay: () => void;
  onOpenLyrics: (song: Song) => void;
  favorites?: string[];
  onToggleFavorite: (songId: string) => void;
  isEnglish: boolean;
  isNightMode?: boolean;
  onOpenAdminManager?: () => void;
  onOpenSongRequest?: () => void;
  onOpenAddToPlaylist?: (song: Song) => void;
  onOpenPlaylistManager?: () => void;
  searchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
  liveListenersBySong?: Record<string, number>;
}

function formatCompactCount(count: number): string {
  const safe = Math.max(0, Math.floor(count || 0));
  if (safe >= 1000000) return `${(safe / 1000000).toFixed(safe >= 10000000 ? 0 : 1)}M`;
  if (safe >= 1000) return `${(safe / 1000).toFixed(safe >= 10000 ? 0 : 1)}K`;
  return String(safe);
}

export const SongList: React.FC<SongListProps> = ({
  songs = [],
  currentSong,
  isPlaying,
  isAudioLoading = false,
  onSelectSong,
  onTogglePlay,
  onOpenLyrics,
  favorites = [],
  onToggleFavorite,
  isEnglish,
  onOpenAdminManager,
  onOpenSongRequest,
  onOpenAddToPlaylist,
  searchQuery: externalSearchQuery,
  onSearchQueryChange,
  liveListenersBySong = {}
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [internalSearchQuery, setInternalSearchQuery] = useState('');
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);

  const activeSearchQuery = externalSearchQuery !== undefined ? externalSearchQuery : internalSearchQuery;

  const handleSearchChange = (val: string) => {
    if (onSearchQueryChange) {
      onSearchQueryChange(val);
    } else {
      setInternalSearchQuery(val);
    }
  };

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, { ml: string; en: string }>();
    CATEGORIES.forEach(c => map.set(c.id, { ml: c.nameMl, en: c.nameEn }));
    return map;
  }, []);

  const filteredSongs = useMemo(() => {
    const songList = songs || [];
    const favList = favorites || [];

    return songList.filter(song => {
      if (!song) return false;
      if (selectedCategory !== 'all' && song.category !== selectedCategory) return false;
      if (showOnlyFavorites && !favList.includes(song.id)) return false;

      if (activeSearchQuery.trim()) {
        const query = activeSearchQuery.toLowerCase().trim();
        const matchesTitleMl = song.titleMl?.toLowerCase().includes(query) ?? false;
        const matchesTitleEn = song.titleEn?.toLowerCase().includes(query) ?? false;
        const matchesMunshid =
          (song.munshid?.toLowerCase().includes(query) || song.munshidEn?.toLowerCase().includes(query)) ?? false;
        const matchesTags = song.tags?.some(t => t.toLowerCase().includes(query)) ?? false;
        const matchesLyrics = (song.lyrics || []).some(
          l => l.ml?.toLowerCase().includes(query) || l.en?.toLowerCase().includes(query)
        );
        if (!matchesTitleMl && !matchesTitleEn && !matchesMunshid && !matchesTags && !matchesLyrics) {
          return false;
        }
      }
      return true;
    });
  }, [songs, selectedCategory, showOnlyFavorites, favorites, activeSearchQuery]);

  return (
    <div className="space-y-6">
      {/* Unified Search & Favorites Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            id="input-search-songs"
            type="text"
            value={activeSearchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={isEnglish ? 'Search titles, munshids, or lyrics…' : 'ഗാനം, ഗായകൻ, വരികൾ തിരയുക…'}
            className="w-full h-11 pl-10 pr-10 rounded-full border text-sm transition-colors focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-muted)',
              color: 'var(--text-primary)'
            }}
          />
          {activeSearchQuery && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full transition-opacity opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Clear search"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          id="btn-filter-favorites"
          type="button"
          onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full border text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          style={{
            backgroundColor: showOnlyFavorites ? 'var(--accent-soft)' : 'var(--bg-surface)',
            borderColor: showOnlyFavorites ? 'var(--border-strong)' : 'var(--border-muted)',
            color: showOnlyFavorites ? 'var(--accent-primary)' : 'var(--text-secondary)'
          }}
        >
          <Heart className={`w-4 h-4 ${showOnlyFavorites ? 'fill-current' : ''}`} />
          <span>{isEnglish ? 'Saved' : 'പ്രിയപ്പെട്ടവ'}</span>
          {favorites.length > 0 && (
            <span className="font-mono-num text-xs opacity-80">{favorites.length}</span>
          )}
        </button>
      </div>

      {/* Clean Underline Category Tabs */}
      <div
        className="flex items-center gap-5 overflow-x-auto scrollbar-none border-b"
        style={{ borderColor: 'var(--border-muted)' }}
      >
        {CATEGORIES.map(cat => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              id={`cat-tab-${cat.id}`}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className="relative pb-3 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              style={{
                color: isSelected ? 'var(--text-primary)' : 'var(--text-muted)'
              }}
            >
              {isEnglish ? cat.nameEn : cat.nameMl}
              {isSelected && (
                <span
                  className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tracklist or Curated Editorial Empty State */}
      {filteredSongs.length === 0 ? (
        <div className="space-y-8 pt-1">
          {/* Calm Editorial Standby Prompt */}
          <div
            className="rounded-3xl border p-8 sm:p-10 text-center space-y-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-muted)'
            }}
          >
            <div
              className="w-12 h-12 rounded-full mx-auto flex items-center justify-center border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-primary)'
              }}
            >
              <Music2 className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h3
                className="font-display text-2xl font-semibold text-balance"
                style={{ color: 'var(--text-primary)' }}
              >
                {songs.length === 0
                  ? (isEnglish ? 'Curating the Broadcast Archive' : 'റേഡിയോ ശേഖരം തയ്യാറാകുന്നു')
                  : (isEnglish ? 'No matching tracks found' : 'ഗാനങ്ങൾ കണ്ടെത്താനായില്ല')}
              </h3>
              <p
                className="text-sm max-w-md mx-auto leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {songs.length === 0
                  ? (isEnglish
                      ? 'Open the Broadcast Studio console to upload tracks directly to the 24/7 cloud stream, or submit a listener request.'
                      : 'അഡ്മിൻ പാനൽ തുറന്ന് മദ്ഹ് ഗാനങ്ങൾ തത്സമയ റേഡിയോ സ്ട്രീമിലേക്ക് ചേർക്കുകയോ ശ്രോതാക്കളുടെ റിക്വസ്റ്റ് അയക്കുകയോ ചെയ്യാം.')
                  : (isEnglish
                      ? 'Adjust your search phrase or switch back to all categories.'
                      : 'മറ്റൊരു വാക്ക് തിരയുക അല്ലെങ്കിൽ എല്ലാ വിഭാഗങ്ങളും തിരഞ്ഞെടുക്കുക.')}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {onOpenAdminManager && (
                <button
                  type="button"
                  onClick={onOpenAdminManager}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer min-h-[44px]"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-ink)'
                  }}
                >
                  <Upload className="w-4 h-4" />
                  <span>{isEnglish ? 'Upload Tracks' : 'ഗാനം ചേർക്കുക'}</span>
                </button>
              )}
              {onOpenSongRequest && (
                <button
                  type="button"
                  onClick={onOpenSongRequest}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border text-sm font-medium transition-colors cursor-pointer min-h-[44px]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <span>{isEnglish ? 'Request a Madh' : 'പാട്ട് ആവശ്യപ്പെടുക'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Heritage Photographic Editorial Features */}
          {songs.length === 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <article
                className="group overflow-hidden rounded-3xl border flex flex-col"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-muted)'
                }}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#0E1812]">
                  <img
                    src={editorialQasidaImg}
                    alt="Leather-bound Qasida poetry manuscript on carved walnut rehal"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 space-y-2 flex-1">
                  <p className="text-xs font-medium" style={{ color: 'var(--accent-primary)' }}>
                    {isEnglish ? '01. Classical Poetry' : '01. ക്ലാസിക്കൽ കാവ്യ പാരമ്പര്യം'}
                  </p>
                  <h4
                    className="font-display text-xl font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {isEnglish ? 'Qaseedathul Burda & Manqoos' : 'ഖസീദത്തുൽ ബുർദ & മൻഖൂസ് മൗലിദ്'}
                  </h4>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {isEnglish
                      ? 'Sacred lines with synchronized Malayalam, Manglish transliteration, and spiritual reflection.'
                      : 'മലയാളം, മംഗ്ലീഷ് വരികളും ആശയ വിവരണവും ഉൾക്കൊള്ളുന്ന ആത്മീയ ഗാനാനുഭവം.'}
                  </p>
                </div>
              </article>

              <article
                className="group overflow-hidden rounded-3xl border flex flex-col"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-muted)'
                }}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#0E1812]">
                  <img
                    src={acousticDafImg}
                    alt="Traditional wooden daf frame drum with brass rings on dark linen"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 space-y-2 flex-1">
                  <p className="text-xs font-medium" style={{ color: 'var(--accent-primary)' }}>
                    {isEnglish ? '02. Malabar Acoustics' : '02. മലബാർ ഈണ പാരമ്പര്യം'}
                  </p>
                  <h4
                    className="font-display text-xl font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {isEnglish ? 'Timeless Daff & Madh Melodies' : 'ദഫ് മുട്ടും മദ്ഹ് ഈണങ്ങളും'}
                  </h4>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {isEnglish
                      ? 'Continuous gapless playback curated for peaceful mornings, majlis nights, and reflection.'
                      : 'പ്രഭാത സ്വലാത്തുകൾക്കും രാത്രികാല ശാന്തതയ്ക്കും ഇടവേളകളില്ലാത്ത ശ്രവണ സംവിധാനം.'}
                  </p>
                </div>
              </article>
            </div>
          )}
        </div>
      ) : (
        /* Apple Music Classical Inspired Precision Tracklist */
        <div
          className="rounded-3xl border overflow-hidden divide-y divide-[var(--border-muted)]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-muted)'
          }}
        >
          {/* Desktop Column Labels */}
          <div
            className="hidden sm:grid sm:grid-cols-12 items-center px-6 py-3 text-xs font-medium"
            style={{
              color: 'var(--text-muted)',
              borderColor: 'var(--border-muted)'
            }}
          >
            <div className="col-span-1">#</div>
            <div className="col-span-5">{isEnglish ? 'Title & Munshid' : 'ഗാനവും ഗായകനും'}</div>
            <div className="col-span-3">{isEnglish ? 'Views & Live' : 'കണ്ടവർ / ലൈവ്'}</div>
            <div className="col-span-3 text-right">{isEnglish ? 'Duration & Actions' : 'സമയം'}</div>
          </div>

          {filteredSongs.map((song, idx) => {
            const isSelected = currentSong?.id === song.id;
            const isTrackPlaying = isPlaying && isSelected;
            const isFav = favorites.includes(song.id);
            const catLabel = categoryNameMap.get(song.category);
            const totalViews = song.playCount || 0;
            const liveNow = liveListenersBySong[song.id] || 0;

            return (
              <div
                key={song.id}
                id={`song-card-${song.id}`}
                onClick={() => (isSelected ? onTogglePlay() : onSelectSong(song))}
                className="group grid grid-cols-12 items-center gap-3 px-4 sm:px-6 py-3.5 transition-colors duration-150 cursor-pointer hover:bg-[var(--bg-hover)]"
                style={{
                  borderColor: 'var(--border-muted)',
                  backgroundColor: isSelected ? 'var(--accent-soft)' : undefined
                }}
              >
                {/* Index / Play Affordance / Live Equalizer */}
                <div className="col-span-2 sm:col-span-1 flex items-center justify-center sm:justify-start">
                  <button
                    id={`btn-play-${song.id}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      isSelected ? onTogglePlay() : onSelectSong(song);
                    }}
                    aria-label={isTrackPlaying ? 'Pause' : 'Play'}
                    className="w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                    style={{
                      backgroundColor: isSelected ? 'var(--accent-primary)' : 'transparent',
                      color: isSelected ? 'var(--accent-ink)' : 'var(--text-secondary)'
                    }}
                  >
                    {isSelected && isAudioLoading ? (
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : isTrackPlaying ? (
                      <div className="flex items-end gap-[2.5px] h-3.5" aria-hidden="true">
                        <span className="w-[2.5px] h-full rounded-full bg-current animate-eq-1" />
                        <span className="w-[2.5px] h-full rounded-full bg-current animate-eq-2" />
                        <span className="w-[2.5px] h-full rounded-full bg-current animate-eq-3" />
                      </div>
                    ) : isSelected ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <>
                        <span className="font-mono-num text-xs group-hover:hidden" style={{ color: 'var(--text-muted)' }}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <Play className="w-4 h-4 fill-current translate-x-0.5 hidden group-hover:block" />
                      </>
                    )}
                  </button>
                </div>

                {/* Track Title & Unboxed Artist Metadata */}
                <div className="col-span-7 sm:col-span-5 min-w-0 pr-2">
                  <h4
                    className="text-sm sm:text-[15px] font-semibold truncate transition-colors"
                    style={{
                      color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)'
                    }}
                  >
                    {isEnglish ? song.titleEn : song.titleMl}
                  </h4>
                  <p
                    className="text-xs truncate mt-0.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {isEnglish ? song.munshidEn : song.munshid}
                    {catLabel && (
                      <span className="hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
                        {' · '}
                        {isEnglish ? catLabel.en : catLabel.ml}
                      </span>
                    )}
                    <span className="sm:hidden" style={{ color: 'var(--text-muted)' }}>
                      {' · '}
                      <span className="font-mono-num">{song.durationFormatted}</span>
                    </span>
                  </p>

                  {/* Mobile inline total views & live listeners */}
                  <div
                    className="flex sm:hidden items-center gap-3 mt-1 text-[11px] font-mono-num"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <span
                      className="inline-flex items-center gap-1"
                      title={isEnglish ? 'Total views' : 'ആകെ കണ്ടവർ'}
                    >
                      <Eye className="w-3 h-3" />
                      <span>{formatCompactCount(totalViews)}</span>
                    </span>
                    <span
                      className="inline-flex items-center gap-1"
                      style={{ color: liveNow > 0 ? 'var(--accent-primary)' : 'var(--text-muted)' }}
                      title={isEnglish ? 'Listening live now' : 'ഇപ്പോൾ ലൈവ് ആയി കേൾക്കുന്നവർ'}
                    >
                      {liveNow > 0 && (
                        <span
                          className="w-1.5 h-1.5 rounded-full animate-pulse"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                          aria-hidden="true"
                        />
                      )}
                      <Headphones className="w-3 h-3" />
                      <span>
                        {formatCompactCount(liveNow)}{' '}
                        {isEnglish ? 'live' : 'ലൈവ്'}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Desktop Total Views & Live Listeners Column */}
                <div className="hidden sm:flex sm:col-span-3 items-center gap-4 text-xs font-mono-num">
                  <span
                    className="inline-flex items-center gap-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                    title={isEnglish ? 'Total views / plays' : 'ആകെ കണ്ടവർ'}
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                    <span>{formatCompactCount(totalViews)}</span>
                  </span>

                  <span
                    className="inline-flex items-center gap-1.5 whitespace-nowrap"
                    style={{ color: liveNow > 0 ? 'var(--accent-primary)' : 'var(--text-muted)' }}
                    title={isEnglish ? 'Listening live now' : 'ഇപ്പോൾ ലൈവ് ആയി കേൾക്കുന്നവർ'}
                  >
                    {liveNow > 0 && (
                      <span
                        className="w-1.5 h-1.5 rounded-full animate-pulse shrink-0"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                        aria-hidden="true"
                      />
                    )}
                    <Headphones className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {formatCompactCount(liveNow)}{' '}
                      <span className="font-sans text-[11px]">
                        {isEnglish ? 'live' : 'ലൈവ്'}
                      </span>
                    </span>
                  </span>
                </div>

                {/* Actions & Tabular Duration */}
                <div
                  className="col-span-3 flex items-center justify-end gap-1 sm:gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    id={`btn-fav-${song.id}`}
                    type="button"
                    onClick={() => onToggleFavorite(song.id)}
                    aria-label={isEnglish ? 'Toggle favorite' : 'പ്രിയപ്പെട്ടവയിൽ ചേർക്കുക'}
                    className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                    style={{ color: isFav ? 'var(--accent-primary)' : 'var(--text-muted)' }}
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>

                  {onOpenAddToPlaylist && (
                    <button
                      id={`btn-add-playlist-${song.id}`}
                      type="button"
                      onClick={() => onOpenAddToPlaylist(song)}
                      aria-label={isEnglish ? 'Add to playlist' : 'പ്ലേലിസ്റ്റിൽ ചേർക്കുക'}
                      className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center transition-colors hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <ListPlus className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    id={`btn-lyrics-${song.id}`}
                    type="button"
                    onClick={() => onOpenLyrics(song)}
                    aria-label={isEnglish ? 'View lyrics' : 'വരികൾ കാണുക'}
                    title={isEnglish ? 'Lyrics' : 'വരികൾ'}
                    className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <BookOpen className="w-4 h-4" />
                  </button>

                  <span
                    className="hidden md:inline-block font-mono-num text-xs w-11 text-right"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {song.durationFormatted}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
