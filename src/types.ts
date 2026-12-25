export type CategoryId = 
  | 'all'
  | 'classic-madh'
  | 'burda'
  | 'baith-moulid'
  | 'ishq-contemporary'
  | 'salawat-dua'
  | 'kids';

export interface SongLyricLine {
  ml: string;
  en: string;
  timeSec?: number;
}

export interface Song {
  id: string;
  titleMl: string;
  titleEn: string;
  munshid: string;
  munshidEn: string;
  category: CategoryId;
  durationSec: number;
  durationFormatted: string;
  scaleType: 'bayati' | 'hijaz' | 'rast' | 'kurd' | 'saba' | 'pentatonic';
  tempoBpm: number;
  rhythmStyle: 'daff_fast' | 'daff_slow' | 'meditative' | 'waltz_sufi' | 'mouled_beat';
  notesSequence: number[]; // MIDI note numbers for procedural melody
  lyrics: SongLyricLine[];
  spiritualMeaning: string;
  spiritualMeaningEn: string;
  backgroundStory?: string;
  arabicPraiseText?: string;
  tags: string[];
  isPopular?: boolean;
  audioUrl?: string; // Blob Object URL for real uploaded audio files
  isCustomUploaded?: boolean; // Flag to indicate user phone upload
  fileSizeFormatted?: string;
  fileName?: string;
  mimeType?: string;
  uploadedAt?: number;
  source?: 'manual' | 'whatsapp_sync' | 'cloud' | 'request';
  whatsappSender?: string;
  whatsappGroupName?: string;
  syncedAt?: number;
  playCount?: number;
}

export interface WhatsAppSyncConfig {
  isEnabled: boolean;
  autoApproveToLive: boolean;
  defaultCategory: CategoryId;
  defaultMunshid: string;
  webhookSecret: string;
  groupName?: string;
  groupInviteUrl?: string;
  lastSyncedAt?: number;
  totalSyncedCount: number;
}

export interface Category {
  id: CategoryId;
  nameMl: string;
  nameEn: string;
  iconName: string;
  descriptionMl: string;
  descriptionEn: string;
}

export interface PlaybackState {
  currentSong: Song | null;
  isPlaying: boolean;
  isRadioMode: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  repeatMode: 'off' | 'one' | 'all';
  isShuffle: boolean;
  sleepTimerMinutesRemaining: number | null;
  isSleepTimerActive: boolean;
}

export interface RadioScheduleItem {
  id: string;
  timeSlot: string;
  titleMl: string;
  titleEn: string;
  descriptionMl: string;
  hostMl: string;
  category: CategoryId;
  icon: string;
}

export interface UserPlaylist {
  id: string;
  name: string;
  description?: string;
  createdAt: number;
  songIds: string[];
  coverColor?: string;
}

export interface SongDedication {
  id: string;
  songId: string;
  songTitleMl: string;
  songTitleEn?: string;
  munshid?: string;
  senderName: string;
  recipientName: string;
  occasion?: string;
  message: string;
  createdAt: number;
  likesCount: number; // "Ameen" reaction count
  themeColor?: string;
}

export interface SongRequest {
  id: string;
  requesterName: string;
  requesterContact?: string;
  songTitle: string;
  munshid?: string;
  message?: string;
  createdAt: number;
  status: 'pending' | 'approved' | 'declined';
  hasAudioFile: boolean;
  fileName?: string;
  fileSizeFormatted?: string;
  durationSec?: number;
  durationFormatted?: string;
  audioChunkCount?: number;
  audioBlob?: Blob;
  audioUrl?: string;
}

export interface LivePresenceStats {
  activeListenersCount: number;
  totalVisitsCount: number;
  activePlayingCount: number;
  liveListenersBySong?: Record<string, number>;
}

