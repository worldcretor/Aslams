import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Song, UserPlaylist, LivePresenceStats } from './types';
import { DAILY_HADITH_AND_SALAWAT, RADIO_SCHEDULE } from './data/madhSongsData';
import { audioEngine, EQ_PRESETS } from './services/audioEngine';
import { getAllCustomSongs } from './services/dbStorage';
import {
  subscribeToCloudSongs,
  getCloudSongAudioUrl,
  cloudAudioUrlCache,
  subscribeToLivePresence,
  sendPresenceHeartbeat,
  removePresence,
  recordSongPlay
} from './services/firebase';
import { Header } from './components/Header';
import { RadioHero } from './components/RadioHero';
import { SongList } from './components/SongList';
import { PlayerBar } from './components/PlayerBar';
import { LyricsModal } from './components/LyricsModal';
import { SleepTimerModal } from './components/SleepTimerModal';
import { RadioScheduleModal } from './components/RadioScheduleModal';
import { AdminSongManagerModal } from './components/AdminSongManagerModal';
import { SongRequestModal } from './components/SongRequestModal';
import { ShareModal } from './components/ShareModal';
import { WhatsAppGroupCard } from './components/WhatsAppGroupCard';
import { PlaylistManagerModal } from './components/PlaylistManagerModal';
import { AddToPlaylistModal } from './components/AddToPlaylistModal';
import { InstallAppModal } from './components/InstallAppModal';
import { LiveCommunityModal } from './components/LiveCommunityModal';
import { IslamicCalendarWidget } from './components/IslamicCalendarWidget';
import { PrayerTimesWidget } from './components/PrayerTimesWidget';
import { AudioStudioModal } from './components/AudioStudioModal';
import { TasbeehModal } from './components/TasbeehModal';
import { MajlisModeModal } from './components/MajlisModeModal';
import { UpNextDrawer } from './components/UpNextDrawer';
import { ThemeId, APP_THEMES } from './types/theme';
import { ThemeSelectorModal } from './components/ThemeSelectorModal';
import {
  Users,
  Palette,
  Music,
  Upload,
  ListMusic,
  ArrowRight,
  Globe,
  AlertCircle,
  X,
  Sliders,
  Maximize2,
  ListOrdered,
  Sparkles
} from 'lucide-react';
import studioEmblemImg from './assets/images/studio_emblem_art_1797680075123.jpg';

export default function App() {
  // Cloud & Local Songs uploaded by Admin
  const [cloudSongs, setCloudSongs] = useState<Song[]>([]);
  const [localCustomSongs, setLocalCustomSongs] = useState<Song[]>([]);
  const [isLoadingSongs, setIsLoadingSongs] = useState<boolean>(true);
  const [isAudioLoading, setIsAudioLoading] = useState<boolean>(false);

  // Combine Admin Cloud Songs + Local Cache (deduplicated & audioUrl preserved)
  const adminUploadedSongs = useMemo(() => {
    const localMap = new Map<string, Song>();
    localCustomSongs.forEach(s => localMap.set(s.id, s));

    const map = new Map<string, Song>();

    cloudSongs.forEach(s => {
      const local = localMap.get(s.id);
      const audioUrl = local?.audioUrl || s.audioUrl || cloudAudioUrlCache.get(s.id) || undefined;
      map.set(s.id, {
        ...s,
        audioUrl,
        isCustomUploaded: true
      });
    });

    localCustomSongs.forEach(s => {
      if (!map.has(s.id)) {
        map.set(s.id, {
          ...s,
          isCustomUploaded: true
        });
      }
    });

    return Array.from(map.values());
  }, [cloudSongs, localCustomSongs]);

  // Use ONLY Admin Uploaded songs
  const songs = useMemo(() => adminUploadedSongs, [adminUploadedSongs]);

  const [currentSongIndex, setCurrentSongIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isRadioMode, setIsRadioMode] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(180);
  const [volume, setVolume] = useState<number>(0.95);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [repeatMode, setRepeatMode] = useState<'off' | 'one' | 'all'>('all');
  const [isShuffle, setIsShuffle] = useState<boolean>(true);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('madh_radio_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isEnglish, setIsEnglish] = useState<boolean>(() => {
    try {
      return localStorage.getItem('madh_radio_lang') === 'en';
    } catch {
      return false;
    }
  });

  // Visual Theme State — defaults to flagship 'madina' (Obsidian Emerald & Antique Brass)
  const [currentTheme, setCurrentTheme] = useState<ThemeId>(() => {
    try {
      const saved = localStorage.getItem('madh_radio_visual_theme') as ThemeId;
      if (saved && APP_THEMES[saved]) return saved;
      return 'madina';
    } catch {
      return 'madina';
    }
  });

  const isNightMode = useMemo(() => {
    return APP_THEMES[currentTheme]?.isDark ?? true;
  }, [currentTheme]);

  // Sync Tailwind .dark class and semantic data-theme attribute on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', currentTheme);
    if (isNightMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', APP_THEMES[currentTheme]?.previewColor || '#060C09');
    }
  }, [currentTheme, isNightMode]);

  const handleSelectTheme = useCallback((themeId: ThemeId) => {
    setCurrentTheme(themeId);
    try {
      localStorage.setItem('madh_radio_visual_theme', themeId);
      localStorage.setItem('madh_radio_theme', APP_THEMES[themeId]?.isDark ? 'night' : 'day');
    } catch (e) {
      console.error(e);
    }
  }, []);

  const handleToggleNightMode = useCallback(() => {
    setCurrentTheme(prev => {
      const nextTheme: ThemeId = prev === 'sufi' ? 'madina' : 'sufi';
      try {
        localStorage.setItem('madh_radio_visual_theme', nextTheme);
        localStorage.setItem('madh_radio_theme', APP_THEMES[nextTheme]?.isDark ? 'night' : 'day');
      } catch (e) {
        console.error(e);
      }
      return nextTheme;
    });
  }, []);

  // Modals state
  const [isThemeModalOpen, setIsThemeModalOpen] = useState<boolean>(false);
  const [lyricsSong, setLyricsSong] = useState<Song | null>(null);
  const [isLyricsOpen, setIsLyricsOpen] = useState<boolean>(false);
  const [isSleepOpen, setIsSleepOpen] = useState<boolean>(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState<boolean>(false);
  const [isAdminManagerOpen, setIsAdminManagerOpen] = useState<boolean>(false);
  const [isSongRequestOpen, setIsSongRequestOpen] = useState<boolean>(false);
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [isPlaylistManagerOpen, setIsPlaylistManagerOpen] = useState<boolean>(false);
  const [isAddToPlaylistOpen, setIsAddToPlaylistOpen] = useState<boolean>(false);
  const [addToPlaylistSong, setAddToPlaylistSong] = useState<Song | null>(null);

  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isAppStandalone, setIsAppStandalone] = useState<boolean>(false);

  const [liveStats, setLiveStats] = useState<LivePresenceStats>({
    activeListenersCount: 1,
    totalVisitsCount: 1,
    activePlayingCount: 1
  });
  const [isLiveCommunityOpen, setIsLiveCommunityOpen] = useState<boolean>(false);

  const [sleepTimerRemaining, setSleepTimerRemaining] = useState<number | null>(null);
  const [playbackNotice, setPlaybackNotice] = useState<string | null>(null);

  // Flagship Studio Suite Modals & Queue State
  const [isAudioStudioOpen, setIsAudioStudioOpen] = useState<boolean>(false);
  const [isTasbeehOpen, setIsTasbeehOpen] = useState<boolean>(false);
  const [isMajlisModeOpen, setIsMajlisModeOpen] = useState<boolean>(false);
  const [isQueueOpen, setIsQueueOpen] = useState<boolean>(false);
  const [priorityQueueIds, setPriorityQueueIds] = useState<string[]>([]);
  const priorityQueueIdsRef = useRef<string[]>([]);
  priorityQueueIdsRef.current = priorityQueueIds;

  // Acoustic Studio EQ & Ambience State (persisted cleanly in localStorage)
  const [eqEnabled, setEqEnabled] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('madh_studio_eq_v1') || 'null');
      return Boolean(saved?.enabled);
    } catch {
      return false;
    }
  });
  const [eqGains, setEqGains] = useState<[number, number, number, number, number]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('madh_studio_eq_v1') || 'null');
      if (Array.isArray(saved?.gains) && saved.gains.length === 5) {
        return saved.gains as [number, number, number, number, number];
      }
    } catch {}
    return [0, 0, 0, 0, 0];
  });
  const [activePresetId, setActivePresetId] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('madh_studio_eq_v1') || 'null');
      return typeof saved?.presetId === 'string' ? saved.presetId : 'flat';
    } catch {
      return 'flat';
    }
  });
  const [hallAmbience, setHallAmbience] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('madh_studio_eq_v1') || 'null');
      return Boolean(saved?.hallAmbience);
    } catch {
      return false;
    }
  });
  const [crossfadeEnabled, setCrossfadeEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('madh_studio_crossfade');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        'madh_studio_eq_v1',
        JSON.stringify({ enabled: eqEnabled, gains: eqGains, presetId: activePresetId, hallAmbience })
      );
    } catch {}
  }, [eqEnabled, eqGains, activePresetId, hallAmbience]);

  useEffect(() => {
    audioEngine.setCrossfade(crossfadeEnabled);
    try {
      localStorage.setItem('madh_studio_crossfade', String(crossfadeEnabled));
    } catch {}
  }, [crossfadeEnabled]);

  const handleToggleEq = useCallback((enabled: boolean) => {
    setEqEnabled(enabled);
    audioEngine.setEqEnabled(enabled);
  }, []);

  const handleChangeEqBand = useCallback((index: number, db: number) => {
    setEqEnabled(true);
    setActivePresetId('custom');
    setEqGains((prev) => {
      const next = [...prev] as [number, number, number, number, number];
      next[index] = db;
      return next;
    });
    audioEngine.setEqEnabled(true);
    audioEngine.setEqBand(index, db);
  }, []);

  const handleSelectEqPreset = useCallback((presetId: string) => {
    const preset = EQ_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setEqGains([...preset.gains] as [number, number, number, number, number]);
    setHallAmbience(preset.hallAmbience);
    setEqEnabled(true);
    audioEngine.setEqPreset(preset.gains, preset.hallAmbience);
  }, []);

  const handleToggleHallAmbience = useCallback((enabled: boolean) => {
    setHallAmbience(enabled);
    if (enabled) setEqEnabled(true);
    audioEngine.setEqEnabled(enabled || eqEnabled);
    audioEngine.setHallAmbience(enabled);
  }, [eqEnabled]);

  const handleResetEq = useCallback(() => {
    setActivePresetId('flat');
    setEqGains([0, 0, 0, 0, 0]);
    setHallAmbience(false);
    setEqEnabled(false);
    audioEngine.setEqPreset([0, 0, 0, 0, 0], false);
    audioEngine.setEqEnabled(false);
  }, []);

  const handlePinPlayNext = useCallback((songId: string) => {
    setPriorityQueueIds((prev) => (prev.includes(songId) ? prev : [...prev, songId]));
  }, []);

  const handleRemovePriority = useCallback((songId: string) => {
    setPriorityQueueIds((prev) => prev.filter((id) => id !== songId));
  }, []);

  const sleepTimerRef = useRef<number | null>(null);
  const playRequestIdRef = useRef<number>(0);
  const handledDeepLinkRef = useRef<boolean>(false);
  const consecutiveErrorsRef = useRef<number>(0);
  const retriedSongsRef = useRef<Set<string>>(new Set());
  const noticeTimerRef = useRef<number | null>(null);
  const songsRef = useRef<Song[]>(songs);
  const safeIndexRef = useRef<number>(0);
  const repeatModeRef = useRef<'off' | 'one' | 'all'>(repeatMode);
  const isShuffleRef = useRef<boolean>(isShuffle);

  const safeIndex = songs.length > 0 ? currentSongIndex % songs.length : 0;
  const currentSong = songs.length > 0 ? songs[safeIndex] : null;
  const nextSong = songs.length > 1 ? songs[(safeIndex + 1) % songs.length] : null;

  songsRef.current = songs;
  safeIndexRef.current = safeIndex;
  repeatModeRef.current = repeatMode;
  isShuffleRef.current = isShuffle;

  // Tracks which song ID was already counted in the current active play session
  // so pause/resume never double-counts total plays.
  const lastCountedSongIdRef = useRef<string | null>(null);

  // Merge remote per-song live listener counts with immediate local playback state
  // (using max(1, count) so the local listener is shown instantly without double-counting).
  const liveListenersBySong = useMemo(() => {
    const counts: Record<string, number> = { ...(liveStats.liveListenersBySong || {}) };
    if (isPlaying && currentSong?.id) {
      counts[currentSong.id] = Math.max(1, counts[currentSong.id] || 0);
    }
    return counts;
  }, [liveStats.liveListenersBySong, isPlaying, currentSong?.id]);

  const showPlaybackNotice = useCallback((msg: string) => {
    setPlaybackNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setPlaybackNotice(null);
    }, 4500);
  }, []);

  const dailyReflection = useMemo(() => {
    const dayIndex = new Date().getDate() % DAILY_HADITH_AND_SALAWAT.length;
    return DAILY_HADITH_AND_SALAWAT[dayIndex];
  }, []);

  // Helper to play a song with cancellation guard & cloud audio resolving
  const playSongAsync = useCallback(async (
    song: Song,
    startSec: number = 0,
    options?: { forceRefresh?: boolean; skipOnMissing?: boolean }
  ) => {
    const requestId = ++playRequestIdRef.current;
    const forceRefresh = Boolean(options?.forceRefresh);
    let audioUrl = forceRefresh
      ? undefined
      : (song.audioUrl || cloudAudioUrlCache.get(song.id));

    if (!audioUrl) {
      setIsAudioLoading(true);
      try {
        audioUrl = await getCloudSongAudioUrl(song, forceRefresh);
      } catch (err) {
        console.error('Failed to load audio for song:', err);
      }
      if (requestId !== playRequestIdRef.current) return;
      setIsAudioLoading(false);
    }

    if (requestId !== playRequestIdRef.current) return;

    if (!audioUrl) {
      console.warn('No playable audio URL found for song:', song.id);
      setIsAudioLoading(false);
      setIsPlaying(false);

      const list = songsRef.current;
      if (options?.skipOnMissing !== false && list.length > 1 && consecutiveErrorsRef.current < list.length - 1) {
        consecutiveErrorsRef.current += 1;
        const currIdx = list.findIndex(s => s.id === song.id);
        const nextIdx = currIdx >= 0 ? (currIdx + 1) % list.length : 0;
        const nextTrack = list[nextIdx];
        if (nextTrack && nextTrack.id !== song.id) {
          showPlaybackNotice(
            isEnglish
              ? `Skipping "${song.titleEn}" — audio unavailable`
              : `"${song.titleMl}" ലോഡ് ആയില്ല — അടുത്ത ഗാനം പ്ലേ ചെയ്യുന്നു`
          );
          setCurrentSongIndex(nextIdx);
          void playSongAsync(nextTrack, 0, { skipOnMissing: true });
        }
      } else {
        showPlaybackNotice(
          isEnglish
            ? 'Unable to load audio. Please check your internet connection.'
            : 'ഓഡിയോ ലോഡ് ചെയ്യാനായില്ല. ഇന്റർനെറ്റ് കണക്ഷൻ പരിശോധിക്കൂ.'
        );
      }
      return;
    }

    const resolvedSong = { ...song, audioUrl };
    setDuration(resolvedSong.durationSec || 180);
    setCurrentTime(startSec);
    audioEngine.play(resolvedSong, startSec);
  }, [isEnglish, showPlaybackNotice]);

  // Real-time Cloud Firestore subscription & Local IndexedDB sync
  useEffect(() => {
    setIsLoadingSongs(true);
    const unsubscribe = subscribeToCloudSongs((firestoreSongs) => {
      setCloudSongs(firestoreSongs);
      setIsLoadingSongs(false);
    });

    getAllCustomSongs().then((local) => {
      setLocalCustomSongs(local);
    }).catch(console.error);

    return () => unsubscribe();
  }, []);

  // Real-time Live Users Presence Subscription
  useEffect(() => {
    const unsubscribe = subscribeToLivePresence((stats) => {
      setLiveStats(stats);
    });

    const handleBeforeUnload = () => {
      removePresence();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      unsubscribe();
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  useEffect(() => {
    sendPresenceHeartbeat(currentSong?.id, currentSong?.titleMl, isPlaying);

    const heartbeatInterval = setInterval(() => {
      sendPresenceHeartbeat(currentSong?.id, currentSong?.titleMl, isPlaying);
    }, 30000);

    return () => clearInterval(heartbeatInterval);
  }, [currentSong?.id, currentSong?.titleMl, isPlaying]);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsAppStandalone(true);
    }
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  // URL deep-link selection (runs once when songs arrive; never restarts on updates)
  useEffect(() => {
    if (handledDeepLinkRef.current || songs.length === 0) return;
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const targetSongId = urlParams.get('song');
      if (targetSongId) {
        const idx = songs.findIndex(s => s.id === targetSongId);
        if (idx !== -1) {
          handledDeepLinkRef.current = true;
          setCurrentSongIndex(idx);
          void playSongAsync(songs[idx], 0);
        }
      } else {
        handledDeepLinkRef.current = true;
      }
    } catch (e) {
      console.error('Deeplink processing error:', e);
    }
  }, [songs, playSongAsync]);

  useEffect(() => {
    try {
      localStorage.setItem('madh_radio_favorites', JSON.stringify(favorites));
    } catch (e) {
      console.error(e);
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem('madh_radio_lang', isEnglish ? 'en' : 'ml');
    } catch (e) {
      console.error(e);
    }
  }, [isEnglish]);

  useEffect(() => {
    if (sleepTimerRemaining !== null && sleepTimerRemaining > 0) {
      sleepTimerRef.current = window.setInterval(() => {
        setSleepTimerRemaining(prev => {
          if (prev === null || prev <= 1) {
            // Smooth luxurious fade-out over 4.5 seconds before pausing
            audioEngine.fadeOutAndPause(4500);
            if (sleepTimerRef.current) clearInterval(sleepTimerRef.current);
            return null;
          }
          return prev - 1;
        });
      }, 60000);

      return () => {
        if (sleepTimerRef.current) clearInterval(sleepTimerRef.current);
      };
    }
  }, [sleepTimerRemaining]);

  const pickNextIndex = useCallback((list: Song[], currentIdx: number, shuffle: boolean) => {
    if (list.length <= 1) return 0;
    if (shuffle && list.length > 2) {
      let candidate = Math.floor(Math.random() * list.length);
      if (candidate === currentIdx) candidate = (currentIdx + 1) % list.length;
      return candidate;
    }
    return (currentIdx + 1) % list.length;
  }, []);

  const nextPreloadedIdxRef = useRef<number | null>(null);

  const handleNextSong = useCallback(() => {
    const list = songsRef.current;
    if (list.length === 0) return;

    // Respect user-pinned Up Next priority queue first
    const pinned = priorityQueueIdsRef.current;
    if (pinned.length > 0) {
      const nextPinnedId = pinned[0];
      const pinnedIdx = list.findIndex((s) => s.id === nextPinnedId);
      setPriorityQueueIds((prev) => prev.slice(1));
      if (pinnedIdx !== -1) {
        nextPreloadedIdxRef.current = null;
        setCurrentSongIndex(pinnedIdx);
        void playSongAsync(list[pinnedIdx], 0);
        return;
      }
    }

    const currIdx = safeIndexRef.current;
    let nextIdx: number;
    if (
      nextPreloadedIdxRef.current !== null &&
      nextPreloadedIdxRef.current >= 0 &&
      nextPreloadedIdxRef.current < list.length &&
      nextPreloadedIdxRef.current !== currIdx
    ) {
      nextIdx = nextPreloadedIdxRef.current;
    } else {
      nextIdx = pickNextIndex(list, currIdx, isShuffleRef.current);
    }
    nextPreloadedIdxRef.current = null;
    setCurrentSongIndex(nextIdx);
    void playSongAsync(list[nextIdx], 0);
  }, [pickNextIndex, playSongAsync]);

  const handlePrevSong = useCallback(() => {
    const list = songsRef.current;
    if (list.length === 0) return;
    nextPreloadedIdxRef.current = null;
    // If more than 4 seconds into the track, restart current track first
    if (audioEngine.getCurrentTime() > 4) {
      audioEngine.seek(0);
      return;
    }
    const prevIdx = (safeIndexRef.current - 1 + list.length) % list.length;
    setCurrentSongIndex(prevIdx);
    void playSongAsync(list[prevIdx], 0);
  }, [playSongAsync]);

  // Wire audio engine listeners cleanly
  useEffect(() => {
    audioEngine.onEnded(() => {
      lastCountedSongIdRef.current = null;
      const list = songsRef.current;
      if (list.length === 0) return;
      if (repeatModeRef.current === 'one') {
        const target = list[safeIndexRef.current];
        if (target) void playSongAsync(target, 0);
      } else if (repeatModeRef.current === 'off' && !isShuffleRef.current && safeIndexRef.current >= list.length - 1) {
        setIsPlaying(false);
      } else {
        handleNextSong();
      }
    });

    audioEngine.onPreloadNext(() => {
      const list = songsRef.current;
      if (list.length <= 1) return;
      const upcomingIdx = pickNextIndex(list, safeIndexRef.current, isShuffleRef.current);
      nextPreloadedIdxRef.current = upcomingIdx;
      const upcoming = list[upcomingIdx];
      if (!upcoming) return;

      const cached = upcoming.audioUrl || cloudAudioUrlCache.get(upcoming.id);
      if (cached) {
        audioEngine.preloadNextSong(upcoming.id, cached);
      } else {
        getCloudSongAudioUrl(upcoming).then((url) => {
          if (url) {
            audioEngine.preloadNextSong(upcoming.id, url);
          }
        }).catch(() => {});
      }
    });

    audioEngine.onTimeUpdate((current, dur) => {
      setCurrentTime(current);
      if (dur && isFinite(dur) && dur > 0) {
        setDuration(dur);
      }
    });

    audioEngine.onPlayStateChange((playing) => {
      setIsPlaying(playing);
      if (playing) {
        consecutiveErrorsRef.current = 0;
        setPlaybackNotice(null);
        const activeSong = songsRef.current[safeIndexRef.current];
        if (activeSong && lastCountedSongIdRef.current !== activeSong.id) {
          lastCountedSongIdRef.current = activeSong.id;
          void recordSongPlay(activeSong.id);
        }
      }
    });

    audioEngine.onBufferingChange((buffering) => {
      setIsAudioLoading(buffering);
    });

    audioEngine.onError((err) => {
      const list = songsRef.current;
      const failedSong = list.find(s => s.id === err.songId) || list[safeIndexRef.current];
      if (!failedSong) return;

      // Retry once by re-fetching fresh chunks from cloud in case local cache was corrupted
      if (!retriedSongsRef.current.has(failedSong.id)) {
        retriedSongsRef.current.add(failedSong.id);
        void playSongAsync(failedSong, 0, { forceRefresh: true });
        return;
      }

      // Skip cleanly to the next song in the radio stream (with loop guard)
      if (list.length > 1 && consecutiveErrorsRef.current < list.length - 1) {
        consecutiveErrorsRef.current += 1;
        const currIdx = list.findIndex(s => s.id === failedSong.id);
        const nextIdx = currIdx >= 0 ? (currIdx + 1) % list.length : 0;
        const nextTrack = list[nextIdx];
        if (nextTrack && nextTrack.id !== failedSong.id) {
          showPlaybackNotice(
            isEnglish
              ? `Could not play "${failedSong.titleEn}" — skipping to next`
              : `"${failedSong.titleMl}" പ്ലേ ചെയ്യാനായില്ല — അടുത്ത ഗാനത്തിലേക്ക് മാറുന്നു`
          );
          setCurrentSongIndex(nextIdx);
          void playSongAsync(nextTrack, 0);
        }
      } else {
        showPlaybackNotice(
          isEnglish
            ? 'Playback error. Please check your connection or try another track.'
            : 'ഗാനം പ്ലേ ചെയ്യാൻ തടസ്സം നേരിട്ടു. ഇന്റർനെറ്റ് പരിശോധിച്ച ശേഷം വീണ്ടും ശ്രമിക്കൂ.'
        );
      }
    });
  }, [handleNextSong, pickNextIndex, playSongAsync, isEnglish, showPlaybackNotice]);

  // Clear notice timeout on unmount
  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  // Lock-screen & Background playback controls via Media Session API
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      if (currentSong) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: isEnglish ? currentSong.titleEn : currentSong.titleMl,
          artist: isEnglish ? currentSong.munshidEn : currentSong.munshid,
          album: 'Madh Madeena',
          artwork: [
            { src: studioEmblemImg, sizes: '512x512', type: 'image/jpeg' }
          ]
        });
      }
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    } catch {}
  }, [currentSong, isPlaying, isEnglish]);

  const handleTogglePlay = useCallback(() => {
    if (songs.length === 0) {
      setIsAdminManagerOpen(true);
      return;
    }
    if (isPlaying) {
      audioEngine.pause();
    } else {
      const target = songs[safeIndex];
      if (!target) return;
      const resolvedUrl = target.audioUrl || cloudAudioUrlCache.get(target.id);
      if (resolvedUrl && audioEngine.isSongLoaded(target.id, resolvedUrl)) {
        const resumed = audioEngine.resume();
        if (resumed) return;
      }
      void playSongAsync(target, currentTime > 0 && currentTime < duration - 2 ? currentTime : 0);
    }
  }, [isPlaying, songs, safeIndex, currentTime, duration, playSongAsync]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler('play', () => {
        if (!audioEngine.getIsPlaying()) handleTogglePlay();
      });
      ms.setActionHandler('pause', () => {
        audioEngine.pause();
      });
      ms.setActionHandler('nexttrack', () => {
        handleNextSong();
      });
      ms.setActionHandler('previoustrack', () => {
        handlePrevSong();
      });
      ms.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          audioEngine.seek(details.seekTime);
        }
      });
    } catch {}
  }, [handleTogglePlay, handleNextSong, handlePrevSong]);

  const handlePlayRadio = useCallback(() => {
    if (songs.length === 0) {
      setIsAdminManagerOpen(true);
      return;
    }
    const target = songs[safeIndex];
    if (target) void playSongAsync(target, 0);
  }, [songs, safeIndex, playSongAsync]);

  const handleSelectSong = useCallback((song: Song) => {
    const idx = songs.findIndex(s => s.id === song.id);
    if (idx !== -1) {
      nextPreloadedIdxRef.current = null;
      retriedSongsRef.current.delete(song.id);
      consecutiveErrorsRef.current = 0;
      setCurrentSongIndex(idx);
      void playSongAsync(song, 0);
    }
  }, [songs, playSongAsync]);

  const handleOpenAddToPlaylist = useCallback((song: Song) => {
    setAddToPlaylistSong(song);
    setIsAddToPlaylistOpen(true);
  }, []);

  const handlePlayPlaylist = useCallback((playlist: UserPlaylist, startIndex: number = 0) => {
    if (!playlist.songIds || playlist.songIds.length === 0) return;
    const targetSongId = playlist.songIds[startIndex] || playlist.songIds[0];
    const targetIndex = songs.findIndex(s => s.id === targetSongId);
    if (targetIndex !== -1) {
      nextPreloadedIdxRef.current = null;
      setCurrentSongIndex(targetIndex);
      void playSongAsync(songs[targetIndex], 0);
      setIsRadioMode(false);
    }
  }, [songs, playSongAsync]);

  const handleSeek = useCallback((seconds: number) => {
    setCurrentTime(seconds);
    audioEngine.seek(seconds);
  }, []);

  const handleVolumeChange = useCallback((vol: number) => {
    setVolume(vol);
    const shouldMute = vol === 0;
    setIsMuted(shouldMute);
    audioEngine.setMute(shouldMute);
    audioEngine.setVolume(vol);
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted(prev => {
      const next = !prev;
      audioEngine.setMute(next);
      return next;
    });
  }, []);

  const handleChangePlaybackRate = useCallback((rate: number) => {
    setPlaybackRate(rate);
    audioEngine.setPlaybackRate(rate);
  }, []);

  const handleToggleFavorite = useCallback((songId: string) => {
    setFavorites(prev =>
      prev.includes(songId) ? prev.filter(id => id !== songId) : [...prev, songId]
    );
  }, []);

  const handleOpenLyricsForSong = useCallback((song: Song) => {
    setLyricsSong(song);
    setIsLyricsOpen(true);
  }, []);

  const handleOpenLyricsCurrent = useCallback(() => {
    if (currentSong) {
      setLyricsSong(currentSong);
      setIsLyricsOpen(true);
    }
  }, [currentSong]);

  const handleRefreshSongs = useCallback(async () => {
    try {
      const local = await getAllCustomSongs();
      setLocalCustomSongs(local);
    } catch (e) {
      console.error('Refresh songs error:', e);
    }
  }, []);

  // Global keyboard shortcuts (ignored when typing in inputs/textareas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key) {
        case ' ':
          e.preventDefault();
          handleTogglePlay();
          break;
        case 'ArrowRight':
          e.preventDefault();
          handleSeek(Math.min(duration || 180, currentTime + 5));
          break;
        case 'ArrowLeft':
          e.preventDefault();
          handleSeek(Math.max(0, currentTime - 5));
          break;
        case 'ArrowUp':
          e.preventDefault();
          handleVolumeChange(Math.min(1, Number((volume + 0.05).toFixed(2))));
          break;
        case 'ArrowDown':
          e.preventDefault();
          handleVolumeChange(Math.max(0, Number((volume - 0.05).toFixed(2))));
          break;
        case 'n':
        case 'N':
          handleNextSong();
          break;
        case 'p':
        case 'P':
          handlePrevSong();
          break;
        case 'm':
        case 'M':
          handleToggleMute();
          break;
        case 'l':
        case 'L':
          if (currentSong) handleOpenLyricsCurrent();
          break;
        case 'e':
        case 'E':
          setIsAudioStudioOpen((prev) => !prev);
          break;
        case 't':
        case 'T':
          setIsTasbeehOpen((prev) => !prev);
          break;
        case 'q':
        case 'Q':
          setIsQueueOpen((prev) => !prev);
          break;
        case 'f':
        case 'F':
          setIsMajlisModeOpen((prev) => !prev);
          break;
        case 'Escape':
          setIsAudioStudioOpen(false);
          setIsTasbeehOpen(false);
          setIsMajlisModeOpen(false);
          setIsQueueOpen(false);
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleTogglePlay,
    handleSeek,
    handleVolumeChange,
    handleNextSong,
    handlePrevSong,
    handleToggleMute,
    handleOpenLyricsCurrent,
    currentSong,
    currentTime,
    duration,
    volume,
  ]);

  return (
    <div
      id="madh-madeena-site-root"
      className="min-h-screen w-full flex flex-col transition-colors duration-300"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)'
      }}
    >
      {/* Clean 3-Zone Top Header */}
      <Header
        onOpenSchedule={() => setIsScheduleOpen(true)}
        onOpenSleepTimer={() => setIsSleepOpen(true)}
        onOpenAdminManager={() => setIsAdminManagerOpen(true)}
        onOpenSongRequest={() => setIsSongRequestOpen(true)}
        onOpenShare={() => setIsShareOpen(true)}
        onOpenPlaylistManager={() => setIsPlaylistManagerOpen(true)}
        onOpenInstall={() => setIsInstallModalOpen(true)}
        onOpenLiveCommunity={() => setIsLiveCommunityOpen(true)}
        onOpenThemeSelector={() => setIsThemeModalOpen(true)}
        currentTheme={currentTheme}
        livePresenceStats={liveStats}
        customSongCount={adminUploadedSongs.length}
        sleepTimerRemaining={sleepTimerRemaining}
        isEnglish={isEnglish}
        onToggleLanguage={() => setIsEnglish(!isEnglish)}
        isRadioMode={isRadioMode}
        onToggleRadioMode={() => setIsRadioMode(!isRadioMode)}
        isNightMode={isNightMode}
        onToggleNightMode={handleToggleNightMode}
        isAppStandalone={isAppStandalone}
      />

      {/* Full-Width Widescreen Responsive Studio Canvas */}
      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-8 pt-5 pb-28 sm:pb-32 space-y-8 sm:space-y-12">
        {/* Studio Workspace Toolbar — Request & Admin side-by-side as requested */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Quiet Live Presence & Mobile Playlists trigger */}
          <div className="flex items-center gap-4 text-xs sm:text-sm">
            <button
              id="btn-header-live-stats"
              type="button"
              onClick={() => setIsLiveCommunityOpen(true)}
              className="inline-flex items-center gap-2 transition-opacity hover:opacity-80 cursor-pointer whitespace-nowrap"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Users className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
              <span className="font-mono-num font-medium" style={{ color: 'var(--text-primary)' }}>
                {liveStats.activeListenersCount}
              </span>
              <span>{isEnglish ? 'listening now' : 'ശ്രോതാക്കൾ'}</span>
            </button>

            <button
              id="btn-header-playlists"
              type="button"
              onClick={() => setIsPlaylistManagerOpen(true)}
              className="md:hidden inline-flex items-center gap-1.5 transition-opacity hover:opacity-80 cursor-pointer whitespace-nowrap"
              style={{ color: 'var(--text-secondary)' }}
            >
              <ListMusic className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
              <span>{isEnglish ? 'Playlists' : 'പ്ലേലിസ്റ്റ്'}</span>
            </button>
          </div>

          {/* Right: Language, Theme, Request, and Admin Console */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              id="btn-language-toggle"
              type="button"
              onClick={() => setIsEnglish(!isEnglish)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border text-xs font-medium whitespace-nowrap transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{
                borderColor: 'var(--border-muted)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-secondary)'
              }}
              title="മലയാളം / English"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{isEnglish ? 'മലയാളം' : 'EN'}</span>
            </button>

            <button
              id="btn-header-theme-selector"
              type="button"
              onClick={() => setIsThemeModalOpen(true)}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{
                borderColor: 'var(--border-muted)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-secondary)'
              }}
              aria-label={isEnglish ? 'Appearance' : 'തീം മാറ്റുക'}
              title={isEnglish ? 'Appearance' : 'തീം മാറ്റുക'}
            >
              <Palette className="w-4 h-4" />
            </button>

            <button
              id="btn-user-request-song"
              type="button"
              onClick={() => setIsSongRequestOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border text-xs font-medium whitespace-nowrap transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-primary)'
              }}
            >
              <Music className="w-3.5 h-3.5" />
              <span>{isEnglish ? 'Request' : 'പാട്ട് അയക്കൂ'}</span>
            </button>

            <button
              id="btn-admin-manager"
              type="button"
              onClick={() => setIsAdminManagerOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border text-xs font-medium whitespace-nowrap transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{
                borderColor: 'var(--border-muted)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)'
              }}
            >
              <Upload className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
              <span>{isEnglish ? 'Admin' : 'അഡ്മിൻ'}</span>
              {adminUploadedSongs.length > 0 && (
                <span className="font-mono-num text-[11px] opacity-65">
                  {adminUploadedSongs.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Flagship Hero Showcase */}
        <RadioHero
          currentSong={currentSong}
          isPlaying={isPlaying}
          isRadioMode={isRadioMode}
          isAudioLoading={isAudioLoading}
          livePresenceStats={liveStats}
          onTogglePlay={handleTogglePlay}
          onPlayRadio={handlePlayRadio}
          onNextSong={handleNextSong}
          onOpenLyrics={handleOpenLyricsCurrent}
          onOpenLiveCommunity={() => setIsLiveCommunityOpen(true)}
          isEnglish={isEnglish}
          nextSongTitle={nextSong ? (isEnglish ? nextSong.titleEn : nextSong.titleMl) : ''}
          onOpenAdminManager={() => setIsAdminManagerOpen(true)}
          onOpenShare={() => setIsShareOpen(true)}
          onOpenSchedule={() => setIsScheduleOpen(true)}
          onOpenSongRequest={() => setIsSongRequestOpen(true)}
          onOpenPlaylistManager={() => setIsPlaylistManagerOpen(true)}
          currentTheme={currentTheme}
        />

        {/* Flagship Studio Suite Quick Strip (Non-intrusive Addition) */}
        <section
          aria-label={isEnglish ? 'Studio Features' : 'പ്രത്യേക സൗകര്യങ്ങൾ'}
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <button
            id="btn-studio-eq"
            type="button"
            onClick={() => setIsAudioStudioOpen(true)}
            className="group flex items-center gap-3.5 p-4 rounded-2xl border text-left transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: eqEnabled ? 'var(--accent-primary)' : 'var(--border-muted)',
            }}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-primary)',
              }}
            >
              <Sliders className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                {isEnglish ? 'Acoustic Studio' : 'സൗണ്ട് & EQ'}
              </p>
              <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                {eqEnabled
                  ? (isEnglish ? (EQ_PRESETS.find((p) => p.id === activePresetId)?.nameEn || 'Custom EQ') : (EQ_PRESETS.find((p) => p.id === activePresetId)?.nameMl || 'കസ്റ്റം EQ'))
                  : (isEnglish ? '5-band EQ & hall reverb' : '5-ബാൻഡ് EQ & റീവേർബ്')}
              </p>
            </div>
          </button>

          <button
            id="btn-studio-tasbeeh"
            type="button"
            onClick={() => setIsTasbeehOpen(true)}
            className="group flex items-center gap-3.5 p-4 rounded-2xl border text-left transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-muted)',
            }}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-primary)',
              }}
            >
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                {isEnglish ? 'Salawat Tasbeeh' : 'സ്വലാത്ത് തസ്ബീഹ്'}
              </p>
              <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                {isEnglish ? 'Digital dhikr counter' : 'ദൈനംദിന ദിക്ർ കൗണ്ടർ'}
              </p>
            </div>
          </button>

          <button
            id="btn-studio-majlis"
            type="button"
            onClick={() => setIsMajlisModeOpen(true)}
            className="group flex items-center gap-3.5 p-4 rounded-2xl border text-left transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-muted)',
            }}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-primary)',
              }}
            >
              <Maximize2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                {isEnglish ? 'Majlis / Car Mode' : 'മജ്‌ലിസ് / കാർ മോഡ്'}
              </p>
              <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                {isEnglish ? 'Full-screen live stage' : 'ഫുൾ-സ്ക്രീൻ സംവിധാനം'}
              </p>
            </div>
          </button>

          <button
            id="btn-studio-queue"
            type="button"
            onClick={() => setIsQueueOpen(true)}
            className="group flex items-center gap-3.5 p-4 rounded-2xl border text-left transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: priorityQueueIds.length > 0 ? 'var(--accent-primary)' : 'var(--border-muted)',
            }}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-primary)',
              }}
            >
              <ListOrdered className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                {isEnglish ? 'Up Next Queue' : 'അടുത്ത ഗാനങ്ങൾ'}
              </p>
              <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                {priorityQueueIds.length > 0
                  ? (isEnglish ? `${priorityQueueIds.length} pinned next` : `${priorityQueueIds.length} എണ്ണം തിരഞ്ഞെടുത്തു`)
                  : (isEnglish ? 'Manage play order' : 'പ്ലേ ക്രമം മാറ്റാം')}
              </p>
            </div>
          </button>
        </section>

        {/* Balanced 12-Column Editorial Studio Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Primary Column (8 cols): Archive & Track Explorer */}
          <section id="song-library" className="lg:col-span-8 space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2
                  className="font-display text-2xl sm:text-3xl font-semibold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {isEnglish ? 'Madh Archive' : 'മദ്ഹ് ഗാനശേഖരം'}
                </h2>
                <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                  {isLoadingSongs
                    ? (isEnglish ? 'Connecting to cloud archive…' : 'ഗാനങ്ങൾ ലോഡ് ചെയ്യുന്നു…')
                    : (isEnglish
                        ? `${songs.length} tracks · Continuous broadcast`
                        : `${songs.length} ഗാനങ്ങൾ · ഇടതടവില്ലാതെ കേൾക്കാം`)}
                </p>
              </div>
            </div>

            <SongList
              songs={songs}
              currentSong={currentSong}
              isPlaying={isPlaying}
              isAudioLoading={isAudioLoading}
              onSelectSong={handleSelectSong}
              onTogglePlay={handleTogglePlay}
              onOpenLyrics={handleOpenLyricsForSong}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              isEnglish={isEnglish}
              isNightMode={isNightMode}
              onOpenAdminManager={() => setIsAdminManagerOpen(true)}
              onOpenSongRequest={() => setIsSongRequestOpen(true)}
              onOpenAddToPlaylist={handleOpenAddToPlaylist}
              onOpenPlaylistManager={() => setIsPlaylistManagerOpen(true)}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              liveListenersBySong={liveListenersBySong}
            />
          </section>

          {/* Secondary Editorial Rail (4 cols) */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Horological Hijri Calendar */}
            <IslamicCalendarWidget isEnglish={isEnglish} />

            {/* Astronomical Prayer Times & Qibla Compass */}
            <PrayerTimesWidget isEnglish={isEnglish} />

            {/* Daily Broadcast Programme Preview */}
            <div
              className="rounded-3xl border p-6 space-y-4"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-muted)'
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <h3
                  className="font-display text-xl font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {isEnglish ? 'Today’s Schedule' : 'ഇന്നത്തെ പരിപാടികൾ'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsScheduleOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium transition-opacity hover:opacity-80 cursor-pointer whitespace-nowrap"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  <span>{isEnglish ? 'Full schedule' : 'എല്ലാം കാണുക'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="divide-y" style={{ borderColor: 'var(--border-muted)' }}>
                {RADIO_SCHEDULE.slice(0, 3).map((slot) => (
                  <div
                    key={slot.id}
                    className="py-3.5 first:pt-1 last:pb-0 space-y-0.5"
                    style={{ borderColor: 'var(--border-muted)' }}
                  >
                    <p
                      className="font-mono-num text-[11px]"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      {slot.timeSlot}
                    </p>
                    <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      {isEnglish ? slot.titleEn : slot.titleMl}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {slot.hostMl}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Daily Salawat & Hadith Reflection */}
            <div
              className="rounded-3xl border p-6 space-y-4"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-muted)'
              }}
            >
              <span className="text-xs font-medium block" style={{ color: 'var(--text-muted)' }}>
                {isEnglish ? 'Daily Reflection' : 'പ്രതിദിന സന്ദേശം'}
              </span>
              <p
                className="font-arabic text-lg sm:text-xl leading-loose text-right"
                style={{ color: 'var(--accent-primary)' }}
                dir="rtl"
              >
                {dailyReflection.salawatText}
              </p>
              <p
                className="text-xs sm:text-sm leading-relaxed font-manjari pt-3 border-t"
                style={{
                  color: 'var(--text-secondary)',
                  borderColor: 'var(--border-muted)'
                }}
              >
                {isEnglish ? dailyReflection.hadithEn : dailyReflection.hadithMl}
              </p>
            </div>

            {/* Official WhatsApp Community Card */}
            <WhatsAppGroupCard
              isNightMode={isNightMode}
              isEnglish={isEnglish}
            />
          </aside>
        </div>

        {/* Quiet Editorial Footer */}
        <footer
          className="pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
          style={{
            borderColor: 'var(--border-muted)',
            color: 'var(--text-muted)'
          }}
        >
          <span className="font-display text-base font-medium" style={{ color: 'var(--text-secondary)' }}>
            Madh Madeena
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setIsScheduleOpen(true)}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {isEnglish ? 'Schedule' : 'സമയക്രമം'}
            </button>
            <button
              type="button"
              onClick={() => setIsSongRequestOpen(true)}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {isEnglish ? 'Requests' : 'റിക്വസ്റ്റ്'}
            </button>
            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {isEnglish ? 'Share' : 'ഷെയർ'}
            </button>
          </div>
        </footer>
      </main>

      {/* Subtle playback recovery notice (only shown when a track fails to load/play) */}
      {playbackNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100%-2rem)] w-fit flex items-center gap-2.5 px-4 py-2.5 rounded-full border shadow-2xl backdrop-blur-xl text-xs font-medium"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)'
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
          <span className="truncate">{playbackNotice}</span>
          <button
            type="button"
            onClick={() => setPlaybackNotice(null)}
            aria-label="Dismiss"
            className="ml-1 opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Flagship Docked Audio Console */}
      <PlayerBar
        currentSong={currentSong}
        isPlaying={isPlaying}
        isRadioMode={isRadioMode}
        isAudioLoading={isAudioLoading}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        isMuted={isMuted}
        playbackRate={playbackRate}
        repeatMode={repeatMode}
        isShuffle={isShuffle}
        sleepTimerRemaining={sleepTimerRemaining}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrevSong}
        onNext={handleNextSong}
        onSeek={handleSeek}
        onVolumeChange={handleVolumeChange}
        onToggleMute={handleToggleMute}
        onToggleShuffle={() => setIsShuffle(!isShuffle)}
        onToggleRepeat={() => setRepeatMode(prev => prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off')}
        onChangePlaybackRate={handleChangePlaybackRate}
        onOpenLyrics={handleOpenLyricsCurrent}
        onOpenSleepTimer={() => setIsSleepOpen(true)}
        onToggleRadioMode={() => setIsRadioMode(!isRadioMode)}
        onOpenShare={() => setIsShareOpen(true)}
        isEnglish={isEnglish}
        isNightMode={isNightMode}
      />

      {/* Modals */}
      <LyricsModal
        song={lyricsSong}
        currentTime={currentTime}
        isOpen={isLyricsOpen}
        onClose={() => setIsLyricsOpen(false)}
        isEnglish={isEnglish}
      />

      <SleepTimerModal
        isOpen={isSleepOpen}
        onClose={() => setIsSleepOpen(false)}
        activeMinutes={sleepTimerRemaining}
        onSetTimer={(mins) => setSleepTimerRemaining(mins)}
        isEnglish={isEnglish}
      />

      <RadioScheduleModal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        isEnglish={isEnglish}
      />

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        currentSong={currentSong}
        isEnglish={isEnglish}
      />

      <SongRequestModal
        isOpen={isSongRequestOpen}
        onClose={() => setIsSongRequestOpen(false)}
        isEnglish={isEnglish}
        isNightMode={isNightMode}
      />

      <AdminSongManagerModal
        isOpen={isAdminManagerOpen}
        onClose={() => setIsAdminManagerOpen(false)}
        isEnglish={isEnglish}
        isNightMode={isNightMode}
        customSongs={adminUploadedSongs}
        onRefreshCustomSongs={handleRefreshSongs}
        currentPlayingSong={currentSong}
        isPlaying={isPlaying}
        onPlaySong={handleSelectSong}
      />

      <PlaylistManagerModal
        isOpen={isPlaylistManagerOpen}
        onClose={() => setIsPlaylistManagerOpen(false)}
        allSongs={songs}
        currentSong={currentSong}
        isPlaying={isPlaying}
        onPlayPlaylist={handlePlayPlaylist}
        onTogglePlay={handleTogglePlay}
        isEnglish={isEnglish}
        isNightMode={isNightMode}
      />

      <AddToPlaylistModal
        isOpen={isAddToPlaylistOpen}
        onClose={() => setIsAddToPlaylistOpen(false)}
        song={addToPlaylistSong}
        isEnglish={isEnglish}
        isNightMode={isNightMode}
      />

      <InstallAppModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        isEnglish={isEnglish}
        isNightMode={isNightMode}
        deferredPrompt={deferredPrompt}
        onInstalledSuccess={() => setIsInstallModalOpen(false)}
      />

      <LiveCommunityModal
        isOpen={isLiveCommunityOpen}
        onClose={() => setIsLiveCommunityOpen(false)}
        stats={liveStats}
        currentSongTitle={currentSong ? (isEnglish ? currentSong.titleEn : currentSong.titleMl) : undefined}
        isEnglish={isEnglish}
        isNightMode={isNightMode}
        onOpenShare={() => setIsShareOpen(true)}
      />

      <ThemeSelectorModal
        isOpen={isThemeModalOpen}
        onClose={() => setIsThemeModalOpen(false)}
        currentTheme={currentTheme}
        onSelectTheme={handleSelectTheme}
        isEnglish={isEnglish}
      />

      <AudioStudioModal
        isOpen={isAudioStudioOpen}
        onClose={() => setIsAudioStudioOpen(false)}
        isEnglish={isEnglish}
        eqEnabled={eqEnabled}
        eqGains={eqGains}
        activePresetId={activePresetId}
        hallAmbience={hallAmbience}
        crossfadeEnabled={crossfadeEnabled}
        onToggleEq={handleToggleEq}
        onChangeBand={handleChangeEqBand}
        onSelectPreset={handleSelectEqPreset}
        onToggleHallAmbience={handleToggleHallAmbience}
        onToggleCrossfade={setCrossfadeEnabled}
        onResetEq={handleResetEq}
      />

      <TasbeehModal
        isOpen={isTasbeehOpen}
        onClose={() => setIsTasbeehOpen(false)}
        isEnglish={isEnglish}
      />

      <MajlisModeModal
        isOpen={isMajlisModeOpen}
        onClose={() => setIsMajlisModeOpen(false)}
        currentSong={currentSong}
        isPlaying={isPlaying}
        isAudioLoading={isAudioLoading}
        currentTime={currentTime}
        duration={duration}
        isShuffle={isShuffle}
        repeatMode={repeatMode}
        isEnglish={isEnglish}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrevSong}
        onNext={handleNextSong}
        onSeek={handleSeek}
        onToggleShuffle={() => setIsShuffle(!isShuffle)}
        onToggleRepeat={() => setRepeatMode(prev => prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off')}
        onOpenLyrics={handleOpenLyricsCurrent}
        onOpenAudioStudio={() => setIsAudioStudioOpen(true)}
      />

      <UpNextDrawer
        isOpen={isQueueOpen}
        onClose={() => setIsQueueOpen(false)}
        songs={songs}
        currentSong={currentSong}
        priorityIds={priorityQueueIds}
        isPlaying={isPlaying}
        isShuffle={isShuffle}
        repeatMode={repeatMode}
        isEnglish={isEnglish}
        onSelectSong={(song) => {
          handleSelectSong(song);
        }}
        onTogglePlay={handleTogglePlay}
        onPlayNext={handlePinPlayNext}
        onRemovePriority={handleRemovePriority}
        onToggleShuffle={() => setIsShuffle(!isShuffle)}
        onToggleRepeat={() => setRepeatMode(prev => prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off')}
      />
    </div>
  );
}
