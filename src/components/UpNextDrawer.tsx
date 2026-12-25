import React, { useMemo, useState } from 'react';
import { Song } from '../types';
import { X, Play, Pause, Shuffle, Repeat, Search, ArrowUp, ListMusic } from 'lucide-react';

interface UpNextDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  songs: Song[];
  currentSong: Song | null;
  priorityIds: string[];
  isPlaying: boolean;
  isShuffle: boolean;
  repeatMode: 'off' | 'one' | 'all';
  isEnglish: boolean;
  onSelectSong: (song: Song) => void;
  onTogglePlay: () => void;
  onPlayNext: (songId: string) => void;
  onRemovePriority: (songId: string) => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
}

export const UpNextDrawer: React.FC<UpNextDrawerProps> = ({
  isOpen,
  onClose,
  songs,
  currentSong,
  priorityIds,
  isPlaying,
  isShuffle,
  repeatMode,
  isEnglish,
  onSelectSong,
  onTogglePlay,
  onPlayNext,
  onRemovePriority,
  onToggleShuffle,
  onToggleRepeat,
}) => {
  const [filter, setFilter] = useState('');

  const { prioritySongs, upcomingSongs } = useMemo(() => {
    const songMap = new Map<string, Song>();
    songs.forEach((s) => songMap.set(s.id, s));

    const pSongs = priorityIds
      .map((id) => songMap.get(id))
      .filter((s): s is Song => Boolean(s) && s?.id !== currentSong?.id);

    const prioritySet = new Set(pSongs.map((s) => s.id));
    const currentIdx = currentSong ? songs.findIndex((s) => s.id === currentSong.id) : -1;

    const ordered: Song[] = [];
    if (songs.length > 0) {
      const start = currentIdx >= 0 ? currentIdx + 1 : 0;
      for (let i = 0; i < songs.length; i++) {
        const s = songs[(start + i) % songs.length];
        if (s && s.id !== currentSong?.id && !prioritySet.has(s.id)) {
          ordered.push(s);
        }
      }
    }

    const q = filter.trim().toLowerCase();
    const matches = (s: Song) =>
      !q ||
      s.titleMl.toLowerCase().includes(q) ||
      s.titleEn.toLowerCase().includes(q) ||
      s.munshid.toLowerCase().includes(q) ||
      s.munshidEn.toLowerCase().includes(q);

    return {
      prioritySongs: pSongs.filter(matches),
      upcomingSongs: ordered.filter(matches),
    };
  }, [songs, currentSong, priorityIds, filter]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isEnglish ? 'Up Next Queue' : 'അടുത്ത ഗാനങ്ങൾ'}
    >
      <div
        className="w-full max-w-md h-full border-l shadow-2xl flex flex-col animate-modal-enter"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 py-5 border-b flex items-center justify-between gap-3 shrink-0"
          style={{ borderColor: 'var(--border-muted)' }}
        >
          <div className="flex items-center gap-2.5">
            <ListMusic className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
            <div>
              <h2 className="font-display text-2xl font-semibold leading-tight">
                {isEnglish ? 'Up Next' : 'അടുത്ത ഗാനങ്ങൾ'}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isEnglish ? `${songs.length} tracks in rotation` : `${songs.length} ഗാനങ്ങൾ ക്യൂവിൽ`}
              </p>
            </div>
          </div>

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

        {/* Playback Mode Row & Quick Search */}
        <div className="px-6 py-4 space-y-3 border-b shrink-0" style={{ borderColor: 'var(--border-muted)' }}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleShuffle}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-full border text-xs font-medium transition-colors cursor-pointer"
              style={{
                borderColor: isShuffle ? 'var(--accent-primary)' : 'var(--border-muted)',
                backgroundColor: isShuffle ? 'var(--accent-soft)' : 'transparent',
                color: isShuffle ? 'var(--accent-primary)' : 'var(--text-secondary)',
              }}
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>{isEnglish ? 'Shuffle' : 'ഷഫിൾ'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleRepeat}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-full border text-xs font-medium transition-colors cursor-pointer"
              style={{
                borderColor: repeatMode !== 'off' ? 'var(--accent-primary)' : 'var(--border-muted)',
                backgroundColor: repeatMode !== 'off' ? 'var(--accent-soft)' : 'transparent',
                color: repeatMode !== 'off' ? 'var(--accent-primary)' : 'var(--text-secondary)',
              }}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>
                {repeatMode === 'one'
                  ? (isEnglish ? 'Repeat One' : 'ഒന്ന് വീണ്ടും')
                  : repeatMode === 'all'
                  ? (isEnglish ? 'Repeat All' : 'എല്ലാം വീണ്ടും')
                  : (isEnglish ? 'Repeat Off' : 'റിപ്പീറ്റ് ഓഫ്')}
              </span>
            </button>
          </div>

          <div
            className="flex items-center gap-2 h-10 px-3.5 rounded-full border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-muted)',
            }}
          >
            <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={isEnglish ? 'Filter queue…' : 'ക്യൂവിൽ തിരയുക…'}
              className="w-full bg-transparent text-xs outline-none placeholder:opacity-60"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        {/* Scrollable Queue Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* Now Playing */}
          {currentSong && (
            <div className="space-y-2">
              <p className="px-2 text-[11px] font-medium" style={{ color: 'var(--accent-primary)' }}>
                {isEnglish ? 'Now Playing' : 'ഇപ്പോൾ കേൾക്കുന്നത്'}
              </p>
              <button
                type="button"
                onClick={onTogglePlay}
                className="w-full flex items-center gap-3 p-3 rounded-2xl border text-left cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-ink)',
                  }}
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current translate-x-0.5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">
                    {isEnglish ? currentSong.titleEn : currentSong.titleMl}
                  </p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                    {isEnglish ? currentSong.munshidEn : currentSong.munshid}
                  </p>
                </div>
                <span className="font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {currentSong.durationFormatted}
                </span>
              </button>
            </div>
          )}

          {/* Priority Queue */}
          {prioritySongs.length > 0 && (
            <div className="space-y-1.5">
              <p className="px-2 text-[11px] font-medium" style={{ color: 'var(--accent-primary)' }}>
                {isEnglish ? 'Pinned to Play Next' : 'അടുത്ത് പ്ലേ ചെയ്യാൻ തിരഞ്ഞെടുത്തവ'}
              </p>
              {prioritySongs.map((song) => (
                <div
                  key={`prio-${song.id}`}
                  className="flex items-center gap-3 px-2 py-2.5 rounded-2xl hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectSong(song)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <p className="text-sm font-medium truncate">
                      {isEnglish ? song.titleEn : song.titleMl}
                    </p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {isEnglish ? song.munshidEn : song.munshid}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemovePriority(song.id)}
                    aria-label="Remove from priority queue"
                    className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Regular Upcoming Tracks */}
          <div className="space-y-1">
            <p className="px-2 text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
              {isEnglish ? 'Coming Up' : 'തുടർന്നു വരുന്നവ'}
            </p>
            {upcomingSongs.length === 0 ? (
              <p className="px-2 py-6 text-xs text-center" style={{ color: 'var(--text-muted)' }}>
                {isEnglish ? 'No upcoming tracks found' : 'ഗാനങ്ങളൊന്നും കണ്ടെത്തിയില്ല'}
              </p>
            ) : (
              upcomingSongs.map((song) => (
                <div
                  key={song.id}
                  className="group flex items-center gap-3 px-2 py-2.5 rounded-2xl hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectSong(song)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <p className="text-sm font-medium truncate">
                      {isEnglish ? song.titleEn : song.titleMl}
                    </p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {isEnglish ? song.munshidEn : song.munshid}
                    </p>
                  </button>
                  <span className="font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {song.durationFormatted}
                  </span>
                  <button
                    type="button"
                    onClick={() => onPlayNext(song.id)}
                    title={isEnglish ? 'Play Next' : 'അടുത്ത് പ്ലേ ചെയ്യുക'}
                    aria-label={isEnglish ? 'Play Next' : 'അടുത്ത് പ്ലേ ചെയ്യുക'}
                    className="w-8 h-8 rounded-full flex items-center justify-center border opacity-75 hover:opacity-100 hover:bg-[var(--accent-soft)] cursor-pointer transition-colors"
                    style={{
                      borderColor: 'var(--border-muted)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
