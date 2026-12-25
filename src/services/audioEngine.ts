import { Song } from '../types';

export interface EqPreset {
  id: string;
  nameMl: string;
  nameEn: string;
  descriptionMl: string;
  descriptionEn: string;
  gains: [number, number, number, number, number]; // dB for 60Hz, 230Hz, 910Hz, 3.6kHz, 14kHz
  hallAmbience: boolean;
}

export const EQ_FREQUENCIES: number[] = [60, 230, 910, 3600, 14000];
export const EQ_LABELS: string[] = ['60', '230', '910', '3.6k', '14k'];

export const EQ_PRESETS: EqPreset[] = [
  {
    id: 'flat',
    nameMl: 'സ്റ്റുഡിയോ ഫ്ലാറ്റ്',
    nameEn: 'Studio Flat',
    descriptionMl: 'യഥാർത്ഥ മാസ്റ്ററിങ് ശബ്ദം',
    descriptionEn: 'Pure uncolored reference',
    gains: [0, 0, 0, 0, 0],
    hallAmbience: false,
  },
  {
    id: 'madh-vocal',
    nameMl: 'മദ്ഹ് വോക്കൽ',
    nameEn: 'Madh Vocal',
    descriptionMl: 'ആത്മീയ വരികൾ തെളിഞ്ഞു കേൾക്കാൻ',
    descriptionEn: 'Crystal-clear lead recitation',
    gains: [-1, 1.5, 3.5, 2.5, 1.5],
    hallAmbience: false,
  },
  {
    id: 'masjid-hall',
    nameMl: 'മസ്ജിദ് ഹാൾ',
    nameEn: 'Masjid Hall',
    descriptionMl: 'വിശാലമായ പള്ളിയന്തരീക്ഷം',
    descriptionEn: 'Warm sacred hall ambience',
    gains: [2, 2.5, 1, 1.5, 2],
    hallAmbience: true,
  },
  {
    id: 'daff-clarity',
    nameMl: 'ദഫ് & ബെയ്‌സ്',
    nameEn: 'Daff Warmth',
    descriptionMl: 'ദഫ് താളത്തിന് ഊഷ്മളത',
    descriptionEn: 'Balanced frame-drum warmth',
    gains: [4, 2, 0.5, 2.5, 1],
    hallAmbience: false,
  },
  {
    id: 'late-night',
    nameMl: 'രാത്രി ശാന്തത',
    nameEn: 'Late Night',
    descriptionMl: 'ഉറങ്ങും മുമ്പ് ശാന്തമായി കേൾക്കാൻ',
    descriptionEn: 'Gentle softened high frequencies',
    gains: [1, 1.5, -0.5, -2.5, -4],
    hallAmbience: false,
  },
];

class MadhAudioEngine {
  // Dual HTML5 Audio Elements for seamless 24/7 continuous playback & real preloading
  private primaryAudio: HTMLAudioElement | null = null;
  private secondaryAudio: HTMLAudioElement | null = null;
  private isUsingPrimary: boolean = true;

  // Optional CORS-safe Web Audio 5-Band EQ & Hall Ambience (only mounted for blob/same-origin URLs)
  private audioCtx: AudioContext | null = null;
  private primarySource: MediaElementAudioSourceNode | null = null;
  private secondarySource: MediaElementAudioSourceNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolverNode: ConvolverNode | null = null;
  private eqGains: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  private hallAmbience: boolean = false;
  private eqEnabled: boolean = false;

  // Track which song is loaded on each slot so preload swapping actually works
  private loadedSongIds: { primary: string | null; secondary: string | null } = {
    primary: null,
    secondary: null,
  };
  private loadedUrls: { primary: string | null; secondary: string | null } = {
    primary: null,
    secondary: null,
  };

  // Active playback state
  private isPlaying: boolean = false;
  private isBuffering: boolean = false;
  private currentSong: Song | null = null;
  private playbackRate: number = 1.0;
  private currentTime: number = 0;
  private duration: number = 0;
  private isMuted: boolean = false;
  private volume: number = 0.95;
  private crossfadeEnabled: boolean = true;
  private hasTriggeredPreloadNext: boolean = false;

  // Active fade timer & deferred seek
  private fadeIntervalId: number | null = null;
  private pendingSeekSec: number | null = null;
  private playGeneration: number = 0;

  // Callbacks
  private onTimeUpdateCallback: ((time: number, duration: number) => void) | null = null;
  private onEndedCallback: (() => void) | null = null;
  private onPlayStateChangeCallback: ((isPlaying: boolean) => void) | null = null;
  private onBufferingChangeCallback: ((isBuffering: boolean) => void) | null = null;
  private onErrorCallback: ((err: { code?: number; name?: string; message?: string; songId?: string }) => void) | null = null;
  private onPreloadNextRequested: (() => void) | null = null;

  constructor() {
    if (typeof document !== 'undefined') {
      this.initAudioElements();
    }
  }

  private createAudioElement(): HTMLAudioElement {
    const audio = new Audio();
    audio.preload = 'auto';
    // Do NOT set crossOrigin='anonymous' — we don't pipe audio through WebAudio,
    // and setting it blocks CORS-less streams and breaks some mobile WebViews.
    audio.setAttribute('playsinline', '');
    (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    audio.volume = this.volume;
    audio.muted = this.isMuted;
    return audio;
  }

  private initAudioElements() {
    if (this.primaryAudio && this.secondaryAudio) return;

    this.primaryAudio = this.createAudioElement();
    this.secondaryAudio = this.createAudioElement();

    this.attachEventListeners(this.primaryAudio, true);
    this.attachEventListeners(this.secondaryAudio, false);
  }

  private get activeAudio(): HTMLAudioElement | null {
    return this.isUsingPrimary ? this.primaryAudio : this.secondaryAudio;
  }

  private get inactiveAudio(): HTMLAudioElement | null {
    return this.isUsingPrimary ? this.secondaryAudio : this.primaryAudio;
  }

  private getSlotKey(isPrimary: boolean): 'primary' | 'secondary' {
    return isPrimary ? 'primary' : 'secondary';
  }

  private isActiveSlot(isPrimary: boolean): boolean {
    return (isPrimary && this.isUsingPrimary) || (!isPrimary && !this.isUsingPrimary);
  }

  private clearFade() {
    if (this.fadeIntervalId !== null) {
      window.clearInterval(this.fadeIntervalId);
      this.fadeIntervalId = null;
    }
  }

  private applyAudioLevels(el: HTMLAudioElement | null) {
    if (!el) return;
    el.muted = this.isMuted;
    el.volume = this.volume;
  }

  private setBuffering(buffering: boolean) {
    if (this.isBuffering === buffering) return;
    this.isBuffering = buffering;
    this.onBufferingChangeCallback?.(buffering);
  }

  private setPlayingState(playing: boolean) {
    if (this.isPlaying === playing) return;
    this.isPlaying = playing;
    this.onPlayStateChangeCallback?.(playing);
  }

  private emitTime(audio: HTMLAudioElement) {
    if (!this.currentSong) return;
    const rawTime = isFinite(audio.currentTime) && audio.currentTime >= 0 ? audio.currentTime : 0;
    const rawDur =
      audio.duration && isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : this.currentSong.durationSec || 180;

    this.currentTime = rawTime;
    this.duration = rawDur;
    this.onTimeUpdateCallback?.(rawTime, rawDur);
  }

  private attachEventListeners(audio: HTMLAudioElement, isPrimary: boolean) {
    audio.addEventListener('timeupdate', () => {
      if (!this.isActiveSlot(isPrimary) || !this.currentSong) return;

      this.emitTime(audio);

      // Trigger preload of next song when 10 seconds remain for gapless rotation
      if (
        this.duration > 15 &&
        this.duration - this.currentTime <= 10 &&
        !this.hasTriggeredPreloadNext
      ) {
        this.hasTriggeredPreloadNext = true;
        this.onPreloadNextRequested?.();
      }
    });

    audio.addEventListener('loadedmetadata', () => {
      if (!this.isActiveSlot(isPrimary) || !this.currentSong) return;

      // Apply deferred seek once metadata is ready (fixes pause/resume & deep-link seeks)
      if (this.pendingSeekSec !== null) {
        const target = this.pendingSeekSec;
        this.pendingSeekSec = null;
        if (target > 0 && isFinite(audio.duration) && audio.duration > 0) {
          try {
            audio.currentTime = Math.min(target, Math.max(0, audio.duration - 0.5));
          } catch {}
        }
      }

      this.emitTime(audio);
    });

    audio.addEventListener('durationchange', () => {
      if (!this.isActiveSlot(isPrimary) || !this.currentSong) return;
      this.emitTime(audio);
    });

    audio.addEventListener('waiting', () => {
      if (!this.isActiveSlot(isPrimary)) return;
      if (this.isPlaying) {
        this.setBuffering(true);
      }
    });

    audio.addEventListener('stalled', () => {
      if (!this.isActiveSlot(isPrimary)) return;
      if (this.isPlaying && audio.readyState < 3) {
        this.setBuffering(true);
      }
    });

    audio.addEventListener('canplay', () => {
      if (!this.isActiveSlot(isPrimary)) return;
      this.setBuffering(false);
    });

    audio.addEventListener('playing', () => {
      if (!this.isActiveSlot(isPrimary)) return;
      this.setBuffering(false);
      this.setPlayingState(true);
    });

    audio.addEventListener('pause', () => {
      if (!this.isActiveSlot(isPrimary)) return;
      // Ignore synthetic pause fired right at the end of a track
      if (audio.ended) return;
      this.setBuffering(false);
      this.setPlayingState(false);
    });

    audio.addEventListener('ended', () => {
      if (!this.isActiveSlot(isPrimary)) return;
      this.clearFade();
      this.setBuffering(false);
      this.isPlaying = false;
      this.currentTime = 0;
      this.hasTriggeredPreloadNext = false;
      this.onPlayStateChangeCallback?.(false);
      this.onEndedCallback?.();
    });

    audio.addEventListener('error', () => {
      if (!this.isActiveSlot(isPrimary)) return;
      // Ignore spurious error emitted when src is intentionally cleared
      if (!audio.getAttribute('src')) return;
      this.clearFade();
      this.setBuffering(false);
      this.setPlayingState(false);

      const mediaErr = audio.error;
      const errDetail = {
        code: mediaErr?.code,
        name: mediaErr ? `MEDIA_ERROR_${mediaErr.code}` : 'MEDIA_ERROR',
        message: mediaErr?.message || 'Unable to decode or load audio stream',
        songId: this.currentSong?.id,
      };
      console.warn('Audio element error:', errDetail);
      this.onErrorCallback?.(errDetail);
    });
  }

  public preloadNextSong(songIdOrUrl: string, maybeUrl?: string) {
    this.initAudioElements();
    const songId = maybeUrl ? songIdOrUrl : null;
    const audioUrl = maybeUrl || songIdOrUrl;
    if (!audioUrl) return;

    const nextAudio = this.inactiveAudio;
    const inactiveKey = this.getSlotKey(!this.isUsingPrimary);
    if (!nextAudio) return;

    if (this.loadedUrls[inactiveKey] === audioUrl && this.loadedSongIds[inactiveKey] === songId) {
      return;
    }

    try {
      nextAudio.pause();
      nextAudio.src = audioUrl;
      nextAudio.load();
      this.loadedSongIds[inactiveKey] = songId;
      this.loadedUrls[inactiveKey] = audioUrl;
    } catch {}
  }

  public isSongLoaded(songId: string, audioUrl?: string): boolean {
    const activeKey = this.getSlotKey(this.isUsingPrimary);
    if (this.loadedSongIds[activeKey] !== songId) return false;
    if (audioUrl && this.loadedUrls[activeKey] !== audioUrl) return false;
    return Boolean(this.activeAudio?.getAttribute('src'));
  }

  public play(song: Song, startFromSec?: number) {
    this.initAudioElements();
    const generation = ++this.playGeneration;
    this.clearFade();

    if (!song.audioUrl) {
      this.currentSong = song;
      this.pendingSeekSec = null;
      this.setBuffering(false);
      if (this.activeAudio) {
        this.activeAudio.pause();
      }
      this.setPlayingState(false);
      return;
    }

    const activeKey = this.getSlotKey(this.isUsingPrimary);
    const inactiveKey = this.getSlotKey(!this.isUsingPrimary);

    const sameSongAlreadyActive =
      this.loadedSongIds[activeKey] === song.id &&
      this.loadedUrls[activeKey] === song.audioUrl &&
      Boolean(this.activeAudio?.getAttribute('src'));

    // Swap to the preloaded inactive slot for true gapless playback when ready
    if (
      !sameSongAlreadyActive &&
      this.loadedSongIds[inactiveKey] === song.id &&
      this.loadedUrls[inactiveKey] === song.audioUrl &&
      this.inactiveAudio?.getAttribute('src')
    ) {
      const oldAudio = this.activeAudio;
      if (oldAudio) {
        try {
          oldAudio.pause();
          oldAudio.currentTime = 0;
        } catch {}
      }
      this.isUsingPrimary = !this.isUsingPrimary;
    }

    const currentEl = this.activeAudio;
    const currentKey = this.getSlotKey(this.isUsingPrimary);
    if (!currentEl) return;

    // Make sure the other slot is completely silent
    const otherEl = this.inactiveAudio;
    if (otherEl && !otherEl.paused) {
      try {
        otherEl.pause();
      } catch {}
    }

    const isSameTrack =
      this.loadedSongIds[currentKey] === song.id &&
      this.loadedUrls[currentKey] === song.audioUrl &&
      Boolean(currentEl.getAttribute('src'));

    this.currentSong = song;
    this.hasTriggeredPreloadNext = false;

    if (!isSameTrack) {
      this.pendingSeekSec = typeof startFromSec === 'number' && startFromSec > 0 ? startFromSec : null;
      this.currentTime = typeof startFromSec === 'number' ? Math.max(0, startFromSec) : 0;
      this.duration = song.durationSec || 180;
      this.loadedSongIds[currentKey] = song.id;
      this.loadedUrls[currentKey] = song.audioUrl;
      this.setBuffering(true);

      currentEl.src = song.audioUrl;
      currentEl.load();
    } else if (typeof startFromSec === 'number') {
      // Only seek explicitly when caller asks to jump to a meaningfully different offset
      if (Math.abs(currentEl.currentTime - startFromSec) > 1.2) {
        if (currentEl.readyState >= 1) {
          try {
            currentEl.currentTime = Math.max(
              0,
              Math.min(startFromSec, (isFinite(currentEl.duration) ? currentEl.duration : song.durationSec || 180))
            );
          } catch {}
        } else {
          this.pendingSeekSec = startFromSec;
        }
      }
    }

    currentEl.playbackRate = this.playbackRate;
    currentEl.muted = this.isMuted;

    // Smooth fade-in only for fresh track starts (never on quick resume), cancellable at any time
    if (!isSameTrack && this.crossfadeEnabled && !this.isMuted && this.volume > 0.2) {
      const startVol = Math.min(0.25, this.volume);
      currentEl.volume = startVol;
      let fadeVol = startVol;
      this.fadeIntervalId = window.setInterval(() => {
        if (generation !== this.playGeneration || this.activeAudio !== currentEl || this.isMuted) {
          this.clearFade();
          return;
        }
        fadeVol = Math.min(this.volume, fadeVol + 0.15);
        currentEl.volume = fadeVol;
        if (fadeVol >= this.volume) {
          this.clearFade();
        }
      }, 65);
    } else {
      currentEl.volume = this.volume;
    }

    const playPromise = currentEl.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          if (generation !== this.playGeneration) return;
          this.setBuffering(false);
          this.setPlayingState(true);
        })
        .catch((err) => {
          if (generation !== this.playGeneration) return;
          this.clearFade();
          this.setBuffering(false);
          const errName = err?.name || '';
          // Rapid track switching aborts the previous play() promise normally — ignore cleanly
          if (errName === 'AbortError') return;

          this.setPlayingState(false);

          if (errName === 'NotAllowedError') {
            console.warn('Autoplay blocked by browser until user taps Play:', err);
            return;
          }

          console.warn('Audio play error:', err);
          this.onErrorCallback?.({
            name: errName || 'PLAY_ERROR',
            message: err?.message || 'Playback failed',
            songId: song.id,
          });
        });
    }
  }

  public resume(): boolean {
    this.initAudioElements();
    const currentEl = this.activeAudio;
    if (!currentEl || !this.currentSong?.audioUrl || !currentEl.getAttribute('src')) {
      return false;
    }

    const generation = ++this.playGeneration;
    this.clearFade();
    currentEl.playbackRate = this.playbackRate;
    this.applyAudioLevels(currentEl);

    const playPromise = currentEl.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          if (generation !== this.playGeneration) return;
          this.setBuffering(false);
          this.setPlayingState(true);
        })
        .catch((err) => {
          if (generation !== this.playGeneration) return;
          if (err?.name === 'AbortError') return;
          this.setBuffering(false);
          this.setPlayingState(false);
          if (err?.name !== 'NotAllowedError') {
            this.onErrorCallback?.({
              name: err?.name || 'RESUME_ERROR',
              message: err?.message || 'Failed to resume playback',
              songId: this.currentSong?.id,
            });
          }
        });
    }
    return true;
  }

  public pause() {
    this.playGeneration++;
    this.clearFade();
    this.setBuffering(false);
    if (this.primaryAudio) this.primaryAudio.pause();
    if (this.secondaryAudio) this.secondaryAudio.pause();
    this.setPlayingState(false);
  }

  public stop() {
    this.pause();
    this.currentTime = 0;
    this.pendingSeekSec = null;
    if (this.activeAudio) {
      try {
        this.activeAudio.currentTime = 0;
      } catch {}
    }
  }

  public seek(seconds: number) {
    if (!this.currentSong) return;
    const audio = this.activeAudio;
    const dur =
      audio?.duration && isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : this.currentSong.durationSec || 180;
    const clamped = Math.max(0, Math.min(seconds, dur));
    this.currentTime = clamped;

    if (audio && audio.readyState >= 1) {
      this.pendingSeekSec = null;
      try {
        audio.currentTime = clamped;
      } catch {}
    } else {
      this.pendingSeekSec = clamped;
    }

    this.onTimeUpdateCallback?.(clamped, dur);
  }

  public setVolume(vol: number) {
    this.clearFade();
    this.volume = Math.max(0, Math.min(1, vol));
    this.applyAudioLevels(this.primaryAudio);
    this.applyAudioLevels(this.secondaryAudio);
  }

  public setMute(muted: boolean) {
    this.clearFade();
    this.isMuted = muted;
    this.applyAudioLevels(this.primaryAudio);
    this.applyAudioLevels(this.secondaryAudio);
  }

  public setPlaybackRate(rate: number) {
    this.playbackRate = rate;
    if (this.primaryAudio) this.primaryAudio.playbackRate = rate;
    if (this.secondaryAudio) this.secondaryAudio.playbackRate = rate;
  }

  public setCrossfade(enabled: boolean) {
    this.crossfadeEnabled = enabled;
  }

  public isCrossfadeActive(): boolean {
    return this.crossfadeEnabled;
  }

  public onPreloadNext(cb: () => void) {
    this.onPreloadNextRequested = cb;
  }

  public onPlayStateChange(cb: (isPlaying: boolean) => void) {
    this.onPlayStateChangeCallback = cb;
  }

  public onBufferingChange(cb: (isBuffering: boolean) => void) {
    this.onBufferingChangeCallback = cb;
  }

  public onTimeUpdate(cb: (time: number, duration: number) => void) {
    this.onTimeUpdateCallback = cb;
  }

  public onEnded(cb: () => void) {
    this.onEndedCallback = cb;
  }

  public onError(cb: (err: { code?: number; name?: string; message?: string; songId?: string }) => void) {
    this.onErrorCallback = cb;
  }

  public getCurrentTime(): number {
    return this.currentTime;
  }

  public getDuration(): number {
    return this.duration;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public getAudioElement(): HTMLAudioElement | null {
    return this.activeAudio;
  }

  private isUrlSafeForWebAudio(url: string | null | undefined): boolean {
    if (!url) return false;
    if (url.startsWith('blob:') || url.startsWith('data:')) return true;
    try {
      const parsed = new URL(url, window.location.href);
      return parsed.origin === window.location.origin;
    } catch {
      return false;
    }
  }

  private createHallImpulse(ctx: AudioContext, durationSec = 1.9, decay = 2.6): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const channelData = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
      }
    }
    return impulse;
  }

  private ensureWebAudioGraph(): boolean {
    const activeUrl = this.loadedUrls[this.getSlotKey(this.isUsingPrimary)];
    // Never risk silencing a cross-origin external stream
    if (!this.isUrlSafeForWebAudio(activeUrl) && !this.audioCtx) {
      return false;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;

      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
        const filters = EQ_FREQUENCIES.map((freq, idx) => {
          const filter = this.audioCtx!.createBiquadFilter();
          filter.type = idx === 0 ? 'lowshelf' : idx === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
          filter.frequency.value = freq;
          filter.Q.value = idx === 0 || idx === EQ_FREQUENCIES.length - 1 ? 0.7 : 1.1;
          filter.gain.value = this.eqGains[idx];
          return filter;
        });
        for (let i = 0; i < filters.length - 1; i++) {
          filters[i].connect(filters[i + 1]);
        }
        this.eqFilters = filters;

        this.dryGain = this.audioCtx.createGain();
        this.dryGain.gain.value = 1;
        this.wetGain = this.audioCtx.createGain();
        this.wetGain.gain.value = 0;
        this.convolverNode = this.audioCtx.createConvolver();
        this.convolverNode.buffer = this.createHallImpulse(this.audioCtx);

        const lastFilter = filters[filters.length - 1];
        lastFilter.connect(this.dryGain);
        this.dryGain.connect(this.audioCtx.destination);

        lastFilter.connect(this.convolverNode);
        this.convolverNode.connect(this.wetGain);
        this.wetGain.connect(this.audioCtx.destination);
      }

      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {});
      }

      // Connect both slots safely once
      if (this.primaryAudio && !this.primarySource && this.isUrlSafeForWebAudio(this.loadedUrls.primary || activeUrl)) {
        this.primarySource = this.audioCtx.createMediaElementSource(this.primaryAudio);
        this.primarySource.connect(this.eqFilters[0]);
      }
      if (this.secondaryAudio && !this.secondarySource && this.isUrlSafeForWebAudio(this.loadedUrls.secondary || activeUrl)) {
        this.secondarySource = this.audioCtx.createMediaElementSource(this.secondaryAudio);
        this.secondarySource.connect(this.eqFilters[0]);
      }
      return true;
    } catch (err) {
      console.warn('Web Audio EQ skipped cleanly:', err);
      return false;
    }
  }

  private syncEqNodes() {
    if (!this.audioCtx || this.eqFilters.length !== EQ_FREQUENCIES.length) return;
    const now = this.audioCtx.currentTime;
    this.eqFilters.forEach((filter, idx) => {
      const target = this.eqEnabled ? this.eqGains[idx] : 0;
      filter.gain.setTargetAtTime(target, now, 0.04);
    });
    if (this.wetGain && this.dryGain) {
      const wetTarget = this.eqEnabled && this.hallAmbience ? 0.22 : 0;
      const dryTarget = this.eqEnabled && this.hallAmbience ? 0.88 : 1.0;
      this.wetGain.gain.setTargetAtTime(wetTarget, now, 0.08);
      this.dryGain.gain.setTargetAtTime(dryTarget, now, 0.08);
    }
  }

  public setEqEnabled(enabled: boolean) {
    this.eqEnabled = enabled;
    if (enabled && !this.audioCtx) {
      this.ensureWebAudioGraph();
    }
    this.syncEqNodes();
  }

  public setEqBand(index: number, gainDb: number) {
    if (index < 0 || index >= 5) return;
    const clamped = Math.max(-8, Math.min(8, gainDb));
    this.eqGains[index] = clamped;
    if (this.eqEnabled && !this.audioCtx) {
      this.ensureWebAudioGraph();
    }
    this.syncEqNodes();
  }

  public setEqPreset(gains: [number, number, number, number, number], hallAmbience: boolean) {
    this.eqGains = [...gains] as [number, number, number, number, number];
    this.hallAmbience = hallAmbience;
    this.eqEnabled = true;
    this.ensureWebAudioGraph();
    this.syncEqNodes();
  }

  public setHallAmbience(enabled: boolean) {
    this.hallAmbience = enabled;
    if (enabled && !this.audioCtx) {
      this.ensureWebAudioGraph();
    }
    this.syncEqNodes();
  }

  public getEqState() {
    return {
      enabled: this.eqEnabled,
      gains: [...this.eqGains] as [number, number, number, number, number],
      hallAmbience: this.hallAmbience,
    };
  }

  /**
   * Gracefully fade volume down and pause (ideal for Sleep Timer completion).
   */
  public fadeOutAndPause(durationMs: number = 4000) {
    this.clearFade();
    const active = this.activeAudio;
    if (!active || !this.isPlaying || this.isMuted) {
      this.pause();
      return;
    }
    const startVol = active.volume;
    const steps = 16;
    const stepMs = Math.max(80, Math.floor(durationMs / steps));
    let currentStep = 0;
    this.fadeIntervalId = window.setInterval(() => {
      currentStep++;
      const ratio = Math.max(0, 1 - currentStep / steps);
      if (this.activeAudio) {
        this.activeAudio.volume = startVol * ratio;
      }
      if (currentStep >= steps) {
        this.clearFade();
        this.pause();
        // Restore saved volume level so next Play starts cleanly
        this.applyAudioLevels(this.primaryAudio);
        this.applyAudioLevels(this.secondaryAudio);
      }
    }, stepMs);
  }
}

export const audioEngine = new MadhAudioEngine();
