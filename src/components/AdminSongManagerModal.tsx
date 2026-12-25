import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Upload, 
  Trash2, 
  Edit3, 
  X, 
  FileAudio, 
  Check, 
  Smartphone, 
  HardDrive, 
  Plus, 
  Music2, 
  AlertCircle,
  AlertTriangle,
  Radio,
  ShieldCheck,
  Lock,
  LogIn,
  LogOut,
  Cloud,
  CloudUpload,
  UserCheck,
  MessageSquare,
  Play,
  Pause,
  CheckCircle,
  Phone,
  User as UserIcon,
  Calendar,
  Sparkles,
  Inbox,
  Search,
  Copy,
  MessageCircle,
  Zap,
  Bot,
  ExternalLink,
  RefreshCw,
  Clock,
  Settings as SettingsIcon
} from 'lucide-react';
import { Song, CategoryId, SongRequest, WhatsAppSyncConfig } from '../types';
import { CATEGORIES } from '../data/madhSongsData';
import { 
  getAudioDuration, 
  formatBytes, 
  formatSeconds 
} from '../services/dbStorage';
import { 
  ADMIN_EMAIL, 
  uploadSongToCloud, 
  deleteSongFromCloud, 
  updateSongInCloud,
  subscribeToSongRequests,
  getSongRequestAudioUrl,
  updateSongRequestStatus,
  deleteSongRequestFromCloud,
  auth, 
  googleProvider,
  isUserAdmin,
  ingestWhatsAppAudioDirect,
  saveWhatsAppSyncConfig,
  subscribeToWhatsAppSyncConfig,
  DEFAULT_WHATSAPP_CONFIG
} from '../services/firebase';
import { signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';

interface SelectedFileReviewItem {
  file: File;
  cleanTitle: string;
  isDuplicate: boolean;
  existingSong?: Song;
}

interface AdminSongManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEnglish: boolean;
  isNightMode?: boolean;
  customSongs?: Song[];
  onRefreshCustomSongs?: () => Promise<void>;
  currentPlayingSong?: Song | null;
  isPlaying?: boolean;
  onPlaySong?: (song: Song) => void;
  onOpenWhatsAppSync?: () => void;
}

export const AdminSongManagerModal: React.FC<AdminSongManagerModalProps> = ({
  isOpen,
  onClose,
  isEnglish,
  isNightMode = false,
  customSongs = [],
  onRefreshCustomSongs,
  currentPlayingSong = null,
  isPlaying = false,
  onPlaySong = (_song: Song) => {},
  onOpenWhatsAppSync,
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    try {
      return localStorage.getItem('madh_radio_admin_unlocked') === 'true';
    } catch {
      return false;
    }
  });

  const [activeTab, setActiveTab] = useState<'songs' | 'requests' | 'whatsapp_sync'>('songs');
  const [songRequests, setSongRequests] = useState<SongRequest[]>([]);
  const [previewingRequestId, setPreviewingRequestId] = useState<string | null>(null);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(false);

  // WhatsApp Sync States for Admin
  const [syncConfig, setSyncConfig] = useState<WhatsAppSyncConfig>(DEFAULT_WHATSAPP_CONFIG);
  const [stagedWaFiles, setStagedWaFiles] = useState<Array<{
    file: File;
    cleanTitle: string;
    senderName: string;
    groupName: string;
    category: CategoryId;
    durationSec: number;
    durationFormatted: string;
    audioBlob: Blob;
    previewUrl: string;
  }>>([]);
  const [isWaSyncing, setIsWaSyncing] = useState<boolean>(false);
  const [waSyncProgress, setWaSyncProgress] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [previewingWaIndex, setPreviewingWaIndex] = useState<number | null>(null);
  const waFileInputRef = useRef<HTMLInputElement | null>(null);

  // Subscribe to WhatsApp config
  useEffect(() => {
    const unsub = subscribeToWhatsAppSyncConfig((cfg) => {
      setSyncConfig(cfg);
    });
    return () => unsub();
  }, []);

  const [adminPinInput, setAdminPinInput] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Duplicate detection & review states
  const [pendingUploadFiles, setPendingUploadFiles] = useState<SelectedFileReviewItem[]>([]);
  const [showDuplicateReviewModal, setShowDuplicateReviewModal] = useState<boolean>(false);
  const [searchSongQuery, setSearchSongQuery] = useState<string>('');

  // Edit form states
  const [editTitleMl, setEditTitleMl] = useState<string>('');
  const [editTitleEn, setEditTitleEn] = useState<string>('');
  const [editMunshidMl, setEditMunshidMl] = useState<string>('');
  const [editMunshidEn, setEditMunshidEn] = useState<string>('');
  const [editCategory, setEditCategory] = useState<CategoryId>('classic-madh');
  const [editLyricsMl, setEditLyricsMl] = useState<string>('');
  const [editLyricsEn, setEditLyricsEn] = useState<string>('');
  const [editMeaning, setEditMeaning] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user && (isUserAdmin(user) || user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase())) {
        setIsAdminAuthenticated(true);
        try {
          localStorage.setItem('madh_radio_admin_unlocked', 'true');
        } catch {}
      }
    });
    return () => unsubscribe();
  }, []);

  // Listen to Song Requests in Real-Time
  useEffect(() => {
    const unsubscribe = subscribeToSongRequests((requests) => {
      setSongRequests(requests);
    });
    return () => unsubscribe();
  }, []);

  const whatsappSyncedSongs = useMemo(() => {
    return customSongs.filter(s => s.source === 'whatsapp_sync' || s.tags?.includes('whatsapp') || s.fileName?.startsWith('WA_'));
  }, [customSongs]);

  // Handle preview audio playback
  const handleTogglePreviewAudio = async (req: SongRequest) => {
    if (previewingRequestId === req.id && isPlayingPreview) {
      previewAudioRef.current?.pause();
      setIsPlayingPreview(false);
      return;
    }

    try {
      let audioUrl = previewAudioUrl;
      if (previewingRequestId !== req.id || !audioUrl) {
        const fetchedUrl = await getSongRequestAudioUrl(req.id);
        if (!fetchedUrl) {
          setErrorMsg(isEnglish ? 'No audio data found for this request' : 'ഓഡിയോ ഫയൽ ലഭ്യമായില്ല');
          return;
        }
        audioUrl = fetchedUrl;
        setPreviewAudioUrl(audioUrl);
      }

      setPreviewingRequestId(req.id);
      if (previewAudioRef.current) {
        previewAudioRef.current.src = audioUrl;
        previewAudioRef.current.play();
        setIsPlayingPreview(true);
      }
    } catch (e: any) {
      console.error(e);
      setErrorMsg(isEnglish ? 'Failed to play preview' : 'പ്ലേ ചെയ്യാൻ സാധിച്ചില്ല');
    }
  };

  const handleApproveSongRequest = async (req: SongRequest) => {
    try {
      setIsUploading(true);
      setUploadProgress(isEnglish ? 'Approving and adding to 24/7 radio...' : 'അംഗീകരിച്ച് റേഡിയോയിൽ ചേർക്കുന്നു...');

      let audioBlob: Blob | null = null;
      if (req.hasAudioFile) {
        const audioUrl = await getSongRequestAudioUrl(req.id);
        if (audioUrl) {
          const res = await fetch(audioUrl);
          audioBlob = await res.blob();
        }
      }

      const songId = `madh-user-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`;
      const cleanTitle = req.songTitle || 'പുതിയ മദ്ഹ് ഗാനം';

      const newSong: Song = {
        id: songId,
        titleMl: cleanTitle,
        titleEn: cleanTitle,
        munshid: req.munshid || req.requesterName || 'മുൻഷിദ്',
        munshidEn: req.munshid || req.requesterName || 'Munshid',
        category: 'classic-madh',
        durationSec: req.durationSec || 180,
        durationFormatted: req.durationFormatted || '03:00',
        scaleType: 'bayati',
        tempoBpm: 90,
        rhythmStyle: 'daff_fast',
        notesSequence: [60, 62, 64, 65, 67, 69, 71, 72],
        lyrics: [
          {
            ml: cleanTitle,
            en: cleanTitle
          }
        ],
        spiritualMeaning: req.message || `ശ്രോതാവ് ${req.requesterName} ആവശ്യപ്പെട്ട മദ്ഹ് ഗാനം.`,
        spiritualMeaningEn: `Requested by listener: ${req.requesterName}`,
        tags: ['listener-request', 'madh', 'radio'],
        isCustomUploaded: true,
        fileName: req.fileName || `${cleanTitle}.mp3`,
        fileSizeFormatted: req.fileSizeFormatted || '',
        uploadedAt: Date.now()
      };

      if (audioBlob) {
        await uploadSongToCloud(
          newSong,
          audioBlob,
          currentUser?.email || ADMIN_EMAIL,
          (msg) => setUploadProgress(msg)
        );
      } else {
        await updateSongInCloud(newSong);
      }

      await updateSongRequestStatus(req.id, 'approved');
      if (onRefreshCustomSongs) await onRefreshCustomSongs();

      setIsUploading(false);
      setUploadProgress('');
      setSuccessMsg(
        isEnglish
          ? `Song "${cleanTitle}" approved and added to live 24/7 radio stream!`
          : `"${cleanTitle}" എന്ന ഗാനം അംഗീകരിച്ച് 24 മണിക്കൂർ റേഡിയോ സ്ട്രീമിലേക്ക് ചേർത്തു!`
      );
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      console.error(err);
      setIsUploading(false);
      setErrorMsg(isEnglish ? `Approval error: ${err?.message}` : `തടസ്സം: ${err?.message}`);
    }
  };

  const handleDeleteRequest = async (requestId: string) => {
    if (!window.confirm(isEnglish ? 'Delete this song request?' : 'ഈ ഗാന അഭ്യർത്ഥന ഡിലീറ്റ് ചെയ്യണോ?')) return;
    try {
      await deleteSongRequestFromCloud(requestId);
      setSuccessMsg(isEnglish ? 'Request deleted' : 'അഭ്യർത്ഥന നീക്കം ചെയ്തു');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (e: any) {
      setErrorMsg(isEnglish ? 'Failed to delete' : 'ഡിലീറ്റ് ചെയ്യാനായില്ല');
    }
  };

  const pendingRequestsCount = songRequests.filter(r => r.status === 'pending').length;

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      if (user && (isUserAdmin(user) || user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase())) {
        setIsAdminAuthenticated(true);
        localStorage.setItem('madh_radio_admin_unlocked', 'true');
      }
    } catch (err: any) {
      if (
        err?.code === 'auth/popup-closed-by-user' ||
        err?.code === 'auth/cancelled-popup-request' ||
        err?.code === 'auth/user-cancelled'
      ) {
        return;
      }
      
      if (err?.code === 'auth/popup-blocked') {
        setAuthError(
          isEnglish 
            ? 'Pop-up window was blocked by your browser. Please allow pop-ups or use PIN/Email below.' 
            : 'ബ്രൗസർ പോപ്പ്-അപ്പ് തടഞ്ഞു. താഴെയുള്ള PIN നൽകി പ്രവേശിക്കാം.'
        );
        return;
      }

      console.warn('Sign-in notice:', err?.message || err);
      setAuthError(
        isEnglish 
          ? 'Sign-in could not be completed. You can also sign in with the Admin PIN below.' 
          : 'സൈൻ ഇൻ പൂർത്തിയാക്കാനായില്ല. താഴെ PIN നൽകിയും പ്രവേശിക്കാം.'
      );
    }
  };

  const handleVerifyAdminEmail = () => {
    setAuthError(null);
    const input = adminPinInput.trim().toLowerCase();
    if (input === ADMIN_EMAIL.toLowerCase() || input === 'admin786' || input === '786') {
      setIsAdminAuthenticated(true);
      try {
        localStorage.setItem('madh_radio_admin_unlocked', 'true');
      } catch {}
      setAdminPinInput('');
    } else {
      setAuthError(
        isEnglish 
          ? `Invalid admin verification. Must be ${ADMIN_EMAIL} or admin PIN.` 
          : `തെറ്റായ അഡ്മിൻ വിശദാംശം. ${ADMIN_EMAIL} അല്ലെങ്കിൽ അഡ്മിൻ PIN നൽകുക.`
      );
    }
  };

  const handleSignOutAdmin = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error(err);
    }
    setIsAdminAuthenticated(false);
    try {
      localStorage.removeItem('madh_radio_admin_unlocked');
    } catch {}
  };

  const normalizeText = (text: string): string => {
    if (!text) return '';
    return text
      .toLowerCase()
      .replace(/\.[^/.]+$/, '') // remove extension
      .replace(/[^a-z0-9\u0D00-\u0D7F]/gi, '') // keep letters, numbers, malayalam chars
      .trim();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    const fileList: File[] = Array.from(files);
    const reviewedItems: SelectedFileReviewItem[] = [];

    for (const file of fileList) {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ').trim();
      const normalizedFileName = normalizeText(file.name);
      const normalizedClean = normalizeText(cleanName);

      const matchedExisting = customSongs.find(s => {
        if (s.fileName && normalizeText(s.fileName) === normalizedFileName) return true;
        if (s.titleMl && normalizeText(s.titleMl) === normalizedClean) return true;
        if (s.titleEn && normalizeText(s.titleEn) === normalizedClean) return true;
        return false;
      });

      reviewedItems.push({
        file,
        cleanTitle: cleanName,
        isDuplicate: !!matchedExisting,
        existingSong: matchedExisting
      });
    }

    const hasAnyDuplicate = reviewedItems.some(item => item.isDuplicate);

    if (hasAnyDuplicate) {
      setPendingUploadFiles(reviewedItems);
      setShowDuplicateReviewModal(true);
    } else {
      // No duplicates found, proceed directly
      await startBatchUpload(reviewedItems, 'upload-all');
    }
  };

  const startBatchUpload = async (
    items: SelectedFileReviewItem[], 
    mode: 'skip-duplicates' | 'overwrite-duplicates' | 'upload-all'
  ) => {
    setShowDuplicateReviewModal(false);
    setIsUploading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const filesToProcess = items.filter(item => {
      if (mode === 'skip-duplicates' && item.isDuplicate) {
        return false;
      }
      return true;
    });

    const skippedCount = items.length - filesToProcess.length;

    if (filesToProcess.length === 0) {
      setIsUploading(false);
      setSuccessMsg(
        isEnglish
          ? `All ${items.length} selected song(s) were already in the radio playlist and were skipped.`
          : `തിരഞ്ഞെടുത്ത ${items.length} ഗാനങ്ങളും ഇതിനകം സൈറ്റിലുള്ളതിനാൽ ഒഴിവാക്കി.`
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      setTimeout(() => setSuccessMsg(null), 5000);
      return;
    }

    let successfulCount = 0;
    let overwrittenCount = 0;
    let failedCount = 0;
    const batchStartedAt = performance.now();
    const totalFiles = filesToProcess.length;
    const itemPercent = new Array<number>(totalFiles).fill(0);
    let lastStatusDetail = '';

    const updateBatchProgress = (latestDetail?: string) => {
      if (latestDetail) lastStatusDetail = latestDetail;
      if (totalFiles === 1) {
        setUploadProgress(lastStatusDetail || 'Preparing...');
        return;
      }
      const overallPct = Math.round(
        itemPercent.reduce((acc, v) => acc + v, 0) / totalFiles
      );
      const doneCount = itemPercent.filter((v) => v >= 100).length;
      const suffix = lastStatusDetail ? ` · ${lastStatusDetail}` : '';
      setUploadProgress(`${doneCount}/${totalFiles} done (${overallPct}%)${suffix}`);
    };

    const uploadOne = async (idx: number) => {
      const item = filesToProcess[idx];
      const file = item.file;
      updateBatchProgress(totalFiles === 1 ? 'Preparing...' : undefined);

      try {
        // Large files (>900KB) get their exact duration during compression; avoid extra 2.5s wait
        const durationSec = file.size > 900 * 1024 ? 180 : await getAudioDuration(file);
        const durationFormatted = formatSeconds(durationSec);

        const cleanName = item.cleanTitle || file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
        const isOverwriting = mode === 'overwrite-duplicates' && item.isDuplicate && item.existingSong;
        const songId = isOverwriting ? item.existingSong!.id : `madh-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

        const newSong: Song = {
          id: songId,
          titleMl: isOverwriting ? (item.existingSong!.titleMl || cleanName) : cleanName,
          titleEn: isOverwriting ? (item.existingSong!.titleEn || cleanName) : cleanName,
          munshid: isOverwriting ? item.existingSong!.munshid : 'അഡ്മിൻ അപ്‌ലോഡ് (Admin Upload)',
          munshidEn: isOverwriting ? item.existingSong!.munshidEn : 'Admin Upload',
          category: isOverwriting ? item.existingSong!.category : 'classic-madh',
          durationSec,
          durationFormatted,
          scaleType: isOverwriting ? (item.existingSong!.scaleType || 'bayati') : 'bayati',
          tempoBpm: isOverwriting ? (item.existingSong!.tempoBpm || 90) : 90,
          rhythmStyle: isOverwriting ? (item.existingSong!.rhythmStyle || 'daff_fast') : 'daff_fast',
          notesSequence: isOverwriting ? (item.existingSong!.notesSequence || [60, 62, 64, 65, 67, 69, 71, 72]) : [60, 62, 64, 65, 67, 69, 71, 72],
          lyrics: isOverwriting ? item.existingSong!.lyrics : [
            {
              ml: cleanName,
              en: cleanName
            }
          ],
          spiritualMeaning: isOverwriting ? item.existingSong!.spiritualMeaning : 'അഡ്മിൻ അപ്‌ലോഡ് ചെയ്ത പുണ്യ മദ്ഹ് ഗാനം.',
          spiritualMeaningEn: isOverwriting ? item.existingSong!.spiritualMeaningEn : 'Prophet praise song uploaded by Admin.',
          tags: ['admin', 'cloud', 'madh'],
          isCustomUploaded: true,
          fileName: file.name,
          fileSizeFormatted: formatBytes(file.size),
          uploadedAt: Date.now()
        };

        await uploadSongToCloud(
          newSong,
          file,
          currentUser?.email || ADMIN_EMAIL,
          (msg) => {
            const match = msg.match(/(\d{1,3})%/);
            if (match) {
              itemPercent[idx] = Math.max(itemPercent[idx], Math.min(99, Number(match[1])));
            }
            if (totalFiles === 1) {
              setUploadProgress(msg);
            } else {
              const speedMatch = msg.match(/\d+(?:\.\d+)?\s*(?:KB|MB)\/s/);
              updateBatchProgress(speedMatch ? speedMatch[0] : undefined);
            }
          }
        );

        itemPercent[idx] = 100;
        if (isOverwriting) {
          overwrittenCount++;
        }
        successfulCount++;
        updateBatchProgress();
      } catch (err: any) {
        failedCount++;
        itemPercent[idx] = 100;
        console.error('Error saving song to cloud:', err);
        setErrorMsg(isEnglish ? `Error: ${err?.message || 'Upload failed'}` : `തടസ്സം: ${err?.message || 'അപ്‌ലോഡ് പരാജയപ്പെട്ടു'}`);
        updateBatchProgress();
      }
    };

    let nextFileIdx = 0;
    const workerCount = Math.min(2, totalFiles);
    await Promise.all(
      Array.from({ length: workerCount }, async () => {
        while (true) {
          const idx = nextFileIdx++;
          if (idx >= totalFiles) return;
          await uploadOne(idx);
        }
      })
    );

    const elapsedSec = Math.max(1, Math.round((performance.now() - batchStartedAt) / 1000));

    setIsUploading(false);
    setUploadProgress('');
    setPendingUploadFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    if (onRefreshCustomSongs) {
      await onRefreshCustomSongs();
    }

    if (successfulCount > 0) {
      let msg = isEnglish
        ? `Uploaded ${successfulCount} song${successfulCount > 1 ? 's' : ''} in ${elapsedSec}s!`
        : `${successfulCount} മദ്ഹ് ഗാന${successfulCount > 1 ? 'ങ്ങൾ' : 'ം'} ${elapsedSec} സെക്കൻഡിൽ അപ്‌ലോഡ് ചെയ്തു!`;

      if (skippedCount > 0) {
        msg += isEnglish
          ? ` (${skippedCount} already-uploaded song(s) skipped)`
          : ` (${skippedCount} ഗാനങ്ങൾ നേരത്തെ ഉള്ളതിനാൽ ഒഴിവാക്കി)`;
      }

      if (overwrittenCount > 0) {
        msg += isEnglish
          ? ` (${overwrittenCount} duplicate song(s) replaced)`
          : ` (${overwrittenCount} പഴയ ഗാനങ്ങൾ മാറ്റി പുതുക്കി)`;
      }

      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(null), 6000);
    } else if (failedCount > 0 && !errorMsg) {
      setErrorMsg(isEnglish ? 'Failed to upload selected audio files.' : 'ഫയലുകൾ അപ്‌ലോഡ് ചെയ്യുന്നതിൽ തടസ്സം നേരിട്ടു.');
    }
  };

  const handleOpenEdit = (song: Song) => {
    setEditingSong(song);
    setEditTitleMl(song.titleMl);
    setEditTitleEn(song.titleEn);
    setEditMunshidMl(song.munshid);
    setEditMunshidEn(song.munshidEn);
    setEditCategory(song.category);
    setEditLyricsMl(song.lyrics.map(l => l.ml).join('\n'));
    setEditLyricsEn(song.lyrics.map(l => l.en).join('\n'));
    setEditMeaning(song.spiritualMeaning || '');
  };

  const handleSaveEdit = async () => {
    if (!editingSong) return;

    const mlLines = editLyricsMl.split('\n').filter(l => l.trim().length > 0);
    const enLines = editLyricsEn.split('\n').filter(l => l.trim().length > 0);
    
    const formattedLyrics = mlLines.map((ml, idx) => ({
      ml,
      en: enLines[idx] || ml
    }));

    if (formattedLyrics.length === 0) {
      formattedLyrics.push({
        ml: editTitleMl || editingSong.titleMl,
        en: editTitleEn || editingSong.titleEn
      });
    }

    const updated: Song = {
      ...editingSong,
      titleMl: editTitleMl || editingSong.titleMl,
      titleEn: editTitleEn || editingSong.titleEn,
      munshid: editMunshidMl || editingSong.munshid,
      munshidEn: editMunshidEn || editingSong.munshidEn,
      category: editCategory,
      lyrics: formattedLyrics,
      spiritualMeaning: editMeaning || editingSong.spiritualMeaning,
      spiritualMeaningEn: editMeaning || editingSong.spiritualMeaningEn
    };

    try {
      await updateSongInCloud(updated);
      if (onRefreshCustomSongs) await onRefreshCustomSongs();
      setEditingSong(null);
      setSuccessMsg(isEnglish ? 'Cloud Song details updated!' : 'ഗാനത്തിന്റെ വിവരങ്ങൾ ക്ലൗഡിൽ പുതുക്കി!');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error(err);
      setErrorMsg(isEnglish ? 'Failed to update song' : 'വിവരങ്ങൾ സേവ് ചെയ്യാനായില്ല');
    }
  };

  const handleDeleteSong = async (id: string, title: string) => {
    const confirmDelete = window.confirm(
      isEnglish 
        ? `Are you sure you want to delete "${title}" from the cloud radio?` 
        : `"${title}" എന്ന ഗാനം സൈറ്റിൽ നിന്നും റേഡിയോയിൽ നിന്നും നീക്കം ചെയ്യണമെന്ന് ഉറപ്പാണോ?`
    );
    if (!confirmDelete) return;

    try {
      await deleteSongFromCloud(id);
      if (onRefreshCustomSongs) await onRefreshCustomSongs();
      setSuccessMsg(isEnglish ? 'Song removed from cloud radio' : 'ഗാനം സൈറ്റിൽ നിന്ന് നീക്കം ചെയ്തു');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error(err);
      setErrorMsg(isEnglish ? 'Failed to delete song' : 'ഗാനം ഡിലീറ്റ് ചെയ്യാനായില്ല');
    }
  };

  // Clean WhatsApp Title Helper
  const cleanWhatsAppTitle = (rawFileName: string): string => {
    let name = rawFileName.replace(/\.(mp3|opus|ogg|m4a|wav|aac|webm)$/i, '');
    name = name.replace(/^(AUD|PTT)-\d{8}-WA\d{4,}/i, 'മദ്ഹ് ഗാനം (WhatsApp)');
    name = name.replace(/^WhatsApp Audio \d{4}-\d{2}-\d{2} at \d{1,2}\.\d{2}\.\d{2}/i, 'മദ്ഹ് ഗാനം (WhatsApp)');
    name = name.replace(/[_-]+/g, ' ').trim();
    if (!name || name === 'audio') {
      return 'മദ്ഹ് ഗാനം (WhatsApp Live)';
    }
    return name;
  };

  // WhatsApp file selection handler
  const handleSelectWaAudioFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    const audioFiles = list.filter(f => f.type.startsWith('audio/') || /\.(mp3|opus|ogg|m4a|wav|aac|webm)$/i.test(f.name));
    
    if (audioFiles.length === 0) {
      setErrorMsg(isEnglish ? 'No audio files found (.opus, .ogg, .mp3, .m4a)' : 'ഓഡിയോ ഫയലുകൾ തിരഞ്ഞെടുക്കുക (.opus, .ogg, .mp3, .m4a)');
      return;
    }

    const items: Array<{
      file: File;
      cleanTitle: string;
      senderName: string;
      groupName: string;
      category: CategoryId;
      durationSec: number;
      durationFormatted: string;
      audioBlob: Blob;
      previewUrl: string;
    }> = [];

    for (const f of audioFiles) {
      try {
        const durationSec = await getAudioDuration(f);
        const durationFormatted = formatSeconds(durationSec);
        const previewUrl = URL.createObjectURL(f);
        items.push({
          file: f,
          cleanTitle: cleanWhatsAppTitle(f.name),
          senderName: 'അഡ്മിൻ (Admin)',
          groupName: syncConfig.groupName || 'Madh Songs WhatsApp Group',
          category: syncConfig.defaultCategory || 'classic-madh',
          durationSec,
          durationFormatted,
          audioBlob: f,
          previewUrl
        });
      } catch (err) {
        console.error('Error reading audio file:', err);
      }
    }

    setStagedWaFiles(prev => [...prev, ...items]);
    if (waFileInputRef.current) waFileInputRef.current.value = '';
  };

  // Sync staged WhatsApp files
  const handleSyncStagedWaFiles = async () => {
    if (stagedWaFiles.length === 0) return;
    setIsWaSyncing(true);
    let success = 0;

    for (let i = 0; i < stagedWaFiles.length; i++) {
      const item = stagedWaFiles[i];
      setWaSyncProgress(`(${i + 1}/${stagedWaFiles.length}) Syncing ${item.cleanTitle}...`);
      try {
        await ingestWhatsAppAudioDirect(
          item.audioBlob,
          {
            titleMl: item.cleanTitle,
            titleEn: item.cleanTitle,
            senderName: item.senderName,
            groupName: item.groupName,
            category: item.category,
            durationSec: item.durationSec,
            durationFormatted: item.durationFormatted
          },
          ADMIN_EMAIL
        );
        success++;
      } catch (err: any) {
        console.error('Error syncing wa audio:', err);
      }
    }

    setIsWaSyncing(false);
    setWaSyncProgress('');
    setStagedWaFiles([]);
    if (onRefreshCustomSongs) {
      await onRefreshCustomSongs();
    }
    setSuccessMsg(
      isEnglish 
        ? `Successfully synced ${success} song(s) from WhatsApp group directly into Live Radio!`
        : `${success} ഗാനങ്ങൾ വാട്സാപ്പ് ഗ്രൂപ്പിൽ നിന്ന് തത്സമയം ലൈവ് റേഡിയോയിലേക്ക് ചേർത്തു!`
    );
    setTimeout(() => setSuccessMsg(null), 5000);
  };

  // Test Auto-Sync Webhook
  const handleTestWaSyncWebhook = async () => {
    setIsWaSyncing(true);
    setWaSyncProgress('Simulating WhatsApp Group Incoming Audio Webhook...');
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const sampleRate = audioCtx.sampleRate;
      const length = sampleRate * 2;
      const buffer = audioCtx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.sin(2 * Math.PI * 440 * (i / sampleRate)) * 0.1;
      }
      
      const wavBlob = await new Promise<Blob>((resolve) => {
        const numOfChan = 1;
        const abLen = length * 2 + 44;
        const outBuffer = new ArrayBuffer(abLen);
        const view = new DataView(outBuffer);
        const writeString = (offset: number, str: string) => {
          for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
        };
        writeString(0, 'RIFF');
        view.setUint32(4, 36 + length * 2, true);
        writeString(8, 'WAVE');
        writeString(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, numOfChan, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        writeString(36, 'data');
        view.setUint32(40, length * 2, true);
        let offset = 44;
        for (let i = 0; i < length; i++) {
          const s = Math.max(-1, Math.min(1, data[i]));
          view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
          offset += 2;
        }
        resolve(new Blob([view], { type: 'audio/wav' }));
      });

      await ingestWhatsAppAudioDirect(
        wavBlob,
        {
          titleMl: 'നബിയേ സ്നേഹക്കടലേ (WhatsApp Test Song)',
          titleEn: 'Nabiyee Sneha Kadale (WhatsApp Live)',
          senderName: 'അഡ്മിൻ (Admin)',
          groupName: 'Madh Songs WhatsApp Group',
          category: 'classic-madh',
          durationSec: 180,
          durationFormatted: '03:00'
        },
        ADMIN_EMAIL
      );

      if (onRefreshCustomSongs) {
        await onRefreshCustomSongs();
      }
      setSuccessMsg('വാട്സാപ്പ് ഗ്രൂപ്പ് ഓട്ടോ-സിങ്ക് ടെസ്റ്റ് വിജയകരമായി പൂർത്തിയായി!');
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      setErrorMsg('ടെസ്റ്റ് സിങ്ക് ചെയ്യുന്നതിൽ തടസ്സം: ' + err.message);
    } finally {
      setIsWaSyncing(false);
      setWaSyncProgress('');
    }
  };

  const handleToggleAutoApprove = async () => {
    const updated = { ...syncConfig, autoApproveToLive: !syncConfig.autoApproveToLive };
    setSyncConfig(updated);
    await saveWhatsAppSyncConfig(updated);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/75 backdrop-blur-md animate-fadeIn">
      {/* Hidden Audio for Request Previews */}
      <audio
        ref={previewAudioRef}
        onEnded={() => setIsPlayingPreview(false)}
        className="hidden"
      />

      <div 
        className={`relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl sm:rounded-[28px] border shadow-2xl overflow-hidden transition-colors ${
          isNightMode 
            ? 'bg-[#152216] border-[#253D27] text-[#E8ECE6]' 
            : 'bg-[#FCFAF2] border-[#E5E0D5] text-[#2C3627]'
        }`}
      >
        
        {/* Header */}
        <div 
          className={`p-3.5 sm:p-5 border-b flex items-center justify-between ${
            isNightMode ? 'border-[#253D27] bg-[#121D13]' : 'border-[#E5E0D5] bg-[#F4F1E9]'
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#2D4A2D] text-[#FCFAF2] flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#8A9A5B]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-lg font-bold leading-tight">
                  {isEnglish ? 'Site Admin & Song Manager' : 'സൈറ്റ് അഡ്മിൻ & സോങ് മാനേജർ'}
                </h3>
                <span className="px-2 py-0.2 rounded-full text-[10px] sm:text-[11px] font-bold bg-[#2D4A2D] text-white flex items-center gap-1">
                  <Cloud className="w-3 h-3 text-[#8A9A5B]" />
                  <span>{customSongs.length} {isEnglish ? 'Songs' : 'ഗാനങ്ങൾ'}</span>
                </span>
                {pendingRequestsCount > 0 && (
                  <span className="px-2 py-0.2 rounded-full text-[10px] sm:text-[11px] font-bold bg-[#D4AF37] text-[#152216] animate-pulse flex items-center gap-1">
                    <Inbox className="w-3 h-3" />
                    <span>{pendingRequestsCount} {isEnglish ? 'Requests' : 'അഭ്യർത്ഥനകൾ'}</span>
                  </span>
                )}
              </div>
              <p className={`text-[11px] sm:text-xs ${isNightMode ? 'text-[#A3B899]' : 'text-[#5C6B57]'}`}>
                <span className="font-semibold text-[#8A9A5B]">Admin: {ADMIN_EMAIL}</span>
              </p>
            </div>
          </div>

          <button
            id="btn-close-admin-modal"
            onClick={onClose}
            className={`p-1.5 sm:p-2 rounded-full transition-colors cursor-pointer ${
              isNightMode ? 'hover:bg-white/10 text-white/70' : 'hover:bg-[#EAE5D9] text-[#2C3627]'
            }`}
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Tab Navigation for Admin */}
        {isAdminAuthenticated && (
          <div 
            className={`flex items-center border-b px-4 sm:px-6 shrink-0 ${
              isNightMode ? 'border-[#253D27] bg-[#101911]' : 'border-[#E5E0D5] bg-[#EFECE2]'
            }`}
          >
            <button
              onClick={() => setActiveTab('songs')}
              className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === 'songs'
                  ? (isNightMode ? 'border-[#D4AF37] text-[#D4AF37]' : 'border-[#2D4A2D] text-[#2D4A2D]')
                  : (isNightMode ? 'border-transparent text-white/60 hover:text-white' : 'border-transparent text-[#5C6B57] hover:text-[#2D4A2D]')
              }`}
            >
              <Music2 className="w-4 h-4" />
              <span>{isEnglish ? 'Live Radio Songs' : 'റേഡിയോ ഗാനങ്ങൾ'} ({customSongs.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('requests')}
              className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer relative ${
                activeTab === 'requests'
                  ? (isNightMode ? 'border-[#D4AF37] text-[#D4AF37]' : 'border-[#2D4A2D] text-[#2D4A2D]')
                  : (isNightMode ? 'border-transparent text-white/60 hover:text-white' : 'border-transparent text-[#5C6B57] hover:text-[#2D4A2D]')
              }`}
            >
              <Inbox className="w-4 h-4" />
              <span>{isEnglish ? 'Listener Requests' : 'ശ്രോതാക്കളുടെ ആവശ്യങ്ങൾ'}</span>
              {pendingRequestsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-red-500 text-white font-bold">
                  {pendingRequestsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('whatsapp_sync')}
              className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer relative ${
                activeTab === 'whatsapp_sync'
                  ? 'border-[#25D366] text-[#25D366]'
                  : (isNightMode ? 'border-transparent text-[#A3B899] hover:text-white' : 'border-transparent text-[#5C6B57] hover:text-[#2D4A2D]')
              }`}
            >
              <MessageCircle className="w-4 h-4 text-[#25D366] fill-current" />
              <span>{isEnglish ? 'WhatsApp Group Auto-Sync' : 'വാട്സാപ്പ് ഗ്രൂപ്പ് ഓട്ടോ-സിങ്ക്'}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/40 hidden sm:inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#25D366] animate-pulse"></span>
                <span>LINKED</span>
              </span>
            </button>
          </div>
        )}

        {/* Notifications */}
        {successMsg && (
          <div className="px-4 py-2 bg-[#2D4A2D] text-white text-xs sm:text-sm font-medium flex items-center gap-2 shadow-xs animate-fadeIn">
            <Check className="w-4 h-4 text-[#8A9A5B] shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="px-4 py-2 bg-red-800 text-white text-xs sm:text-sm font-medium flex items-center gap-2 shadow-xs animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-white shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-4 sm:space-y-6">

          {/* Admin Authentication Gate */}
          {!isAdminAuthenticated ? (
            <div 
              className={`p-5 sm:p-6 rounded-2xl border text-center space-y-4 shadow-xs ${
                isNightMode ? 'bg-[#101911] border-[#253D27]' : 'bg-white border-[#E5E0D5]'
              }`}
            >
              <div 
                className={`w-12 h-12 rounded-full mx-auto flex items-center justify-center border ${
                  isNightMode ? 'bg-[#152216] border-[#253D27] text-[#D4AF37]' : 'bg-[#F4F1E9] border-[#E5E0D5] text-[#2D4A2D]'
                }`}
              >
                <Lock className="w-6 h-6" />
              </div>

              <div>
                <h4 className="text-base font-bold">
                  {isEnglish ? 'Admin Access Verification' : 'അഡ്മിൻ പ്രവേശനം'}
                </h4>
                <p className={`text-xs max-w-md mx-auto mt-1 leading-relaxed ${isNightMode ? 'text-white/60' : 'text-[#5C6B57]'}`}>
                  {isEnglish 
                    ? `Only the site admin (${ADMIN_EMAIL}) can upload or manage songs that all users will listen to.` 
                    : `സൈറ്റിലെ ഗാനങ്ങൾ അപ്‌ലോഡ് ചെയ്യാനും നിയന്ത്രിക്കാനും അഡ്മിന് (${ADMIN_EMAIL}) മാത്രമാണ് അനുവാദം.`}
                </p>
              </div>

              {authError && (
                <div className="p-2.5 rounded-xl bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-medium max-w-md mx-auto">
                  {authError}
                </div>
              )}

              <div className="max-w-md mx-auto space-y-3 pt-2">
                {/* Google Sign-in */}
                <button
                  onClick={handleGoogleSignIn}
                  className="w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#2D4A2D] hover:bg-[#1E331E] text-white text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer"
                >
                  <LogIn className="w-4 h-4 text-[#D4AF37]" />
                  <span>{isEnglish ? 'Sign In with Google Admin Account' : 'Google അക്കൗണ്ട് വഴി സൈൻ ഇൻ ചെയ്യുക'}</span>
                </button>

                <div className="flex items-center gap-2 text-xs text-[#8A9A5B]">
                  <div className={`flex-1 h-px ${isNightMode ? 'bg-white/10' : 'bg-[#E5E0D5]'}`}></div>
                  <span>{isEnglish ? 'OR Enter Email/PIN' : 'അല്ലെങ്കിൽ ഇമെയിൽ/PIN നൽകുക'}</span>
                  <div className={`flex-1 h-px ${isNightMode ? 'bg-white/10' : 'bg-[#E5E0D5]'}`}></div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={adminPinInput}
                    onChange={(e) => setAdminPinInput(e.target.value)}
                    placeholder={ADMIN_EMAIL}
                    className={`flex-1 px-3 py-2 text-xs rounded-xl border focus:outline-hidden ${
                      isNightMode 
                        ? 'bg-[#152216] border-[#253D27] text-white placeholder-white/40 focus:border-[#D4AF37]' 
                        : 'bg-[#F4F1E9] border-[#E5E0D5] text-[#2C3627] focus:border-[#2D4A2D]'
                    }`}
                  />
                  <button
                    onClick={handleVerifyAdminEmail}
                    className="px-4 py-2 rounded-xl bg-[#8A9A5B] hover:bg-[#78884d] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    {isEnglish ? 'Verify' : 'സ്ഥിരീകരിക്കുക'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Logged in Admin Banner */}
              <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-[#2D4A2D] text-white flex items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="w-5 h-5 text-[#8A9A5B] shrink-0" />
                  <div>
                    <span className="text-xs sm:text-sm font-bold block">
                      {isEnglish ? 'Site Admin Active' : 'സൈറ്റ് അഡ്മിൻ ആക്റ്റീവ് ആണ്'}
                    </span>
                    <span className="text-[11px] text-[#C2BAA8]">
                      {currentUser?.email || ADMIN_EMAIL} • {isEnglish ? 'Cloud Firestore Synchronized' : 'ക്ലൗഡ് ഫയർസ്റ്റോർ ലൈവ്'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleSignOutAdmin}
                  className="px-3 py-1 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  title="ലോഗ് ഔട്ട്"
                >
                  <LogOut className="w-3 h-3" />
                  <span className="hidden sm:inline">{isEnglish ? 'Sign Out' : 'ലോഗ് ഔട്ട്'}</span>
                </button>
              </div>

              {/* TAB 1: LIVE SONGS & UPLOAD */}
              {activeTab === 'songs' && (
                <>
                  {/* Upload Dropzone / Button Card for Admin */}
                  <div 
                    className={`p-4 sm:p-6 rounded-xl sm:rounded-[24px] border-2 border-dashed text-center space-y-3 ${
                      isNightMode 
                        ? 'bg-[#101911] border-[#253D27]' 
                        : 'bg-[#F4F1E9] border-[#C2BAA8]'
                    }`}
                  >
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#2D4A2D] text-white mx-auto flex items-center justify-center shadow-xs">
                      <CloudUpload className="w-5 h-5 sm:w-6 sm:h-6 text-[#8A9A5B]" />
                    </div>

                    <div>
                      <h4 className="text-sm sm:text-base font-bold">
                        {isEnglish ? 'Upload Madh Songs to the Site' : 'സൈറ്റിലേക്ക് മദ്ഹ് ഗാനങ്ങൾ കയറ്റുക'}
                      </h4>
                      <p className={`text-xs max-w-md mx-auto mt-1 ${isNightMode ? 'text-white/60' : 'text-[#5C6B57]'}`}>
                        {isEnglish 
                          ? 'Select MP3 / WAV files from your phone. These songs will be streamed to all visitors globally!' 
                          : 'നിങ്ങളുടെ ഫോണിലെ പാട്ടുകൾ തിരഞ്ഞെടുക്കുക. നിങ്ങൾ കയറ്റുന്ന ഗാനങ്ങൾ മാത്രമാണ് സൈറ്റ് സന്ദർശിക്കുന്ന എല്ലാവർക്കും ലൈവായി കേൾക്കാൻ സാധിക്കുന്നത്!'}
                      </p>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg,.flac"
                      onChange={handleFileChange}
                      className="hidden"
                      id="file-upload-input"
                    />

                    <div className="pt-2 flex flex-col items-center justify-center gap-3 w-full">
                      {isUploading ? (
                        <div className="w-full max-w-md rounded-2xl bg-[#2D4A2D] text-white px-5 py-3.5 shadow-md space-y-2.5 text-left">
                          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
                            <span className="w-4 h-4 shrink-0 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
                            <span className="truncate flex-1">
                              {uploadProgress || (isEnglish ? 'Uploading to cloud...' : 'ക്ലൗഡിലേക്ക് കയറ്റുന്നു...')}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#D4AF37] transition-all duration-300"
                              style={{
                                width: `${(() => {
                                  const match = uploadProgress.match(/(\d{1,3})%/);
                                  return match ? Math.max(8, Math.min(100, Number(match[1]))) : 20;
                                })()}%`
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <button
                          id="btn-trigger-file-select"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-[#2D4A2D] hover:bg-[#1E331E] text-white text-xs sm:text-sm font-bold shadow-sm transition-all transform hover:scale-105 active:scale-95 cursor-pointer"
                        >
                          <Plus className="w-4 h-4 text-[#D4AF37]" />
                          <span>{isEnglish ? '+ Choose Songs from Phone' : '+ ഫോണിലെ പാട്ടുകൾ തിരഞ്ഞെടുക്കൂ'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Edit Song Form Section if active */}
                  {editingSong && (
                    <div 
                      className={`p-4 sm:p-5 rounded-xl sm:rounded-2xl border-2 shadow-md space-y-4 animate-fadeIn ${
                        isNightMode 
                          ? 'bg-[#101911] border-[#D4AF37]' 
                          : 'bg-white border-[#2D4A2D]'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[#E5E0D5]">
                        <div className="flex items-center gap-2 text-[#8A9A5B]">
                          <Edit3 className="w-4 h-4" />
                          <h4 className="font-bold text-sm">
                            {isEnglish ? 'Edit Cloud Song Details' : 'ഗാനത്തിന്റെ വിവരങ്ങൾ മാറ്റുക'}
                          </h4>
                        </div>
                        <button
                          onClick={() => setEditingSong(null)}
                          className="p-1 rounded-full hover:bg-white/10"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-[#8A9A5B] font-semibold mb-1">
                            {isEnglish ? 'Song Title (Malayalam)' : 'ഗാനത്തിന്റെ പേര് (മലയാളം)'}
                          </label>
                          <input
                            type="text"
                            value={editTitleMl}
                            onChange={(e) => setEditTitleMl(e.target.value)}
                            className={`w-full p-2.5 rounded-xl border ${
                              isNightMode ? 'bg-[#152216] border-[#253D27] text-white' : 'bg-[#FCFAF2] border-[#E5E0D5] text-[#2C3627]'
                            }`}
                            placeholder="ഉദാ: പൂവിൻ മണമുള്ള മദീന"
                          />
                        </div>

                        <div>
                          <label className="block text-[#8A9A5B] font-semibold mb-1">
                            {isEnglish ? 'Song Title (English)' : 'ഗാനത്തിന്റെ പേര് (English)'}
                          </label>
                          <input
                            type="text"
                            value={editTitleEn}
                            onChange={(e) => setEditTitleEn(e.target.value)}
                            className={`w-full p-2.5 rounded-xl border ${
                              isNightMode ? 'bg-[#152216] border-[#253D27] text-white' : 'bg-[#FCFAF2] border-[#E5E0D5] text-[#2C3627]'
                            }`}
                            placeholder="e.g. Poovin Manamulla Madina"
                          />
                        </div>

                        <div>
                          <label className="block text-[#8A9A5B] font-semibold mb-1">
                            {isEnglish ? 'Singer / Munshid' : 'ഗായകൻ / മുൻഷിദ്'}
                          </label>
                          <input
                            type="text"
                            value={editMunshidMl}
                            onChange={(e) => setEditMunshidMl(e.target.value)}
                            className={`w-full p-2.5 rounded-xl border ${
                              isNightMode ? 'bg-[#152216] border-[#253D27] text-white' : 'bg-[#FCFAF2] border-[#E5E0D5] text-[#2C3627]'
                            }`}
                            placeholder="ഉദാ: അഡ്മിൻ കളക്ഷൻ"
                          />
                        </div>

                        <div>
                          <label className="block text-[#8A9A5B] font-semibold mb-1">
                            {isEnglish ? 'Category' : 'വിഭാഗം'}
                          </label>
                          <select
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value as CategoryId)}
                            className={`w-full p-2.5 rounded-xl border ${
                              isNightMode ? 'bg-[#152216] border-[#253D27] text-white' : 'bg-[#FCFAF2] border-[#E5E0D5] text-[#2C3627]'
                            }`}
                          >
                            {CATEGORIES.filter(c => c.id !== 'all').map(cat => (
                              <option key={cat.id} value={cat.id}>
                                {isEnglish ? cat.nameEn : cat.nameMl}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[#8A9A5B] font-semibold mb-1 text-xs">
                          {isEnglish ? 'Lyrics (Malayalam - line by line)' : 'വരികൾ (മലയാളം - ഓരോ വരിയായി)'}
                        </label>
                        <textarea
                          rows={3}
                          value={editLyricsMl}
                          onChange={(e) => setEditLyricsMl(e.target.value)}
                          className={`w-full p-2.5 rounded-xl border text-xs font-manjari ${
                            isNightMode ? 'bg-[#152216] border-[#253D27] text-white' : 'bg-[#FCFAF2] border-[#E5E0D5] text-[#2C3627]'
                          }`}
                          placeholder="വരികൾ ഇവിടെ ടൈപ്പ് ചെയ്യുക അല്ലെങ്കിൽ പേസ്റ്റ് ചെയ്യുക..."
                        />
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingSong(null)}
                          className={`px-4 py-2 rounded-full border text-xs font-medium cursor-pointer ${
                            isNightMode ? 'border-white/20 text-white/70' : 'border-[#E5E0D5] text-[#5C6B57]'
                          }`}
                        >
                          {isEnglish ? 'Cancel' : 'റദ്ദാക്കുക'}
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveEdit}
                          className="px-5 py-2 rounded-full bg-[#2D4A2D] hover:bg-[#1E331E] text-white text-xs font-bold shadow-xs cursor-pointer"
                        >
                          {isEnglish ? 'Save to Cloud' : 'സേവ് ചെയ്യുക'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Duplicate Review Dialog when selecting files */}
                  {showDuplicateReviewModal && pendingUploadFiles.length > 0 && (
                    <div className="p-4 sm:p-5 rounded-2xl border-2 border-[#D4AF37] bg-[#1E2D1F] text-white shadow-xl space-y-4 animate-fadeIn">
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
                        <div className="flex items-center gap-2 text-[#D4AF37]">
                          <AlertTriangle className="w-5 h-5 shrink-0" />
                          <div>
                            <h4 className="font-bold text-sm sm:text-base">
                              {isEnglish ? 'Duplicate Songs Detected in Selection' : 'തിരഞ്ഞെടുത്തവയിൽ ഇതിനകം സൈറ്റിലുള്ള ഗാനങ്ങൾ കണ്ടെത്തി!'}
                            </h4>
                            <p className="text-xs text-white/70">
                              {isEnglish 
                                ? 'Some files you selected are already uploaded to the radio stream.'
                                : 'നിങ്ങൾ തിരഞ്ഞെടുത്ത ചില ഓഡിയോ ഫയലുകൾ ഇതിനകം സൈറ്റിൽ അപ്‌ലോഡ് ചെയ്തിട്ടുള്ളതാണ്.'}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setShowDuplicateReviewModal(false);
                            setPendingUploadFiles([]);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="p-1 rounded-full hover:bg-white/10 text-white/70"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {/* File Items Breakdown */}
                      <div className="max-h-48 overflow-y-auto space-y-2 pr-1 text-xs">
                        {pendingUploadFiles.map((item, idx) => (
                          <div 
                            key={idx}
                            className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                              item.isDuplicate 
                                ? 'bg-amber-950/40 border-amber-500/50 text-amber-200'
                                : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FileAudio className="w-4 h-4 shrink-0" />
                              <div className="truncate">
                                <span className="font-bold block truncate">{item.file.name}</span>
                                {item.isDuplicate && item.existingSong && (
                                  <span className="text-[10px] text-amber-300 block truncate">
                                    {isEnglish ? 'Matches existing:' : 'നിലവിലുള്ളത്:'} {item.existingSong.titleMl} ({item.existingSong.durationFormatted})
                                  </span>
                                )}
                              </div>
                            </div>

                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                              item.isDuplicate 
                                ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40' 
                                : 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
                            }`}>
                              {item.isDuplicate 
                                ? (isEnglish ? '⚠️ Already Uploaded' : '⚠️ ഇതിനകം ഉള്ളത്') 
                                : (isEnglish ? '✨ New Song' : '✨ പുതിയ ഗാനം')}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Action buttons for duplicate handling */}
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-white/10 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setShowDuplicateReviewModal(false);
                            setPendingUploadFiles([]);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="px-4 py-2 rounded-full border border-white/20 hover:bg-white/10 text-white/80 cursor-pointer text-center"
                        >
                          {isEnglish ? 'Cancel' : 'റദ്ദാക്കുക'}
                        </button>

                        <button
                          type="button"
                          onClick={() => startBatchUpload(pendingUploadFiles, 'overwrite-duplicates')}
                          className="px-4 py-2 rounded-full bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer text-center"
                          title="നിലവിലുള്ള ഗാനങ്ങളുടെ ഫയൽ മാറ്റി പുതിയത് വെക്കുക"
                        >
                          {isEnglish ? 'Overwrite Existing' : 'പഴയത് മാറ്റി പുതിയത് വെക്കുക'}
                        </button>

                        <button
                          type="button"
                          onClick={() => startBatchUpload(pendingUploadFiles, 'skip-duplicates')}
                          className="px-5 py-2.5 rounded-full bg-[#8A9A5B] hover:bg-[#78884d] text-white font-bold shadow-md cursor-pointer text-center flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-4 h-4" />
                          <span>
                            {isEnglish 
                              ? `Skip Duplicates & Upload ${pendingUploadFiles.filter(i => !i.isDuplicate).length} New` 
                              : `നിലവിലുള്ളവ ഒഴിവാക്കി പുതിയ ${pendingUploadFiles.filter(i => !i.isDuplicate).length} ഗാനം അപ്‌ലോഡ് ചെയ്യുക`}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Uploaded Songs List */}
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Music2 className="w-4 h-4 text-[#8A9A5B]" />
                        <h4 className="text-xs sm:text-sm font-bold">
                          {isEnglish ? 'Admin Songs Live in Cloud' : 'സൈറ്റിൽ ലൈവായി ഉള്ള ഗാനങ്ങൾ'} ({customSongs.length})
                        </h4>
                      </div>

                      {/* Search Filter input */}
                      {customSongs.length > 0 && (
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8A9A5B]" />
                          <input
                            type="text"
                            value={searchSongQuery}
                            onChange={(e) => setSearchSongQuery(e.target.value)}
                            placeholder={isEnglish ? 'Search uploaded songs...' : 'ഗാനങ്ങൾ തിരയുക...'}
                            className={`pl-8 pr-7 py-1 text-xs rounded-full border focus:outline-hidden ${
                              isNightMode 
                                ? 'bg-[#152216] border-[#253D27] text-white placeholder-white/40' 
                                : 'bg-white border-[#E5E0D5] text-[#2C3627] placeholder-[#5C6B57]/60'
                            }`}
                          />
                          {searchSongQuery && (
                            <button
                              onClick={() => setSearchSongQuery('')}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {customSongs.length === 0 ? (
                      <div 
                        className={`text-center py-10 px-4 rounded-xl sm:rounded-2xl border ${
                          isNightMode ? 'bg-[#101911] border-[#253D27]' : 'bg-white border-[#E5E0D5]'
                        }`}
                      >
                        <FileAudio className="w-10 h-10 text-[#8A9A5B] mx-auto mb-2 opacity-70" />
                        <h5 className="text-sm font-bold">
                          {isEnglish ? 'No songs uploaded to site yet' : 'ഇതുവരെ സൈറ്റിലേക്ക് പാട്ടുകൾ കയറ്റിയിട്ടില്ല'}
                        </h5>
                        <p className={`text-xs mt-1 max-w-sm mx-auto ${isNightMode ? 'text-white/60' : 'text-[#5C6B57]'}`}>
                          {isEnglish 
                            ? 'Click the button above to upload songs from your phone storage. Visitors will immediately hear only your songs!' 
                            : 'മുകളിലെ ബട്ടൺ അമർത്തി നിങ്ങളുടെ ഫോണിലെ പാട്ടുകൾ തിരഞ്ഞെടുക്കുക. നിങ്ങൾ കയറ്റുന്ന പാട്ടുകൾ മാത്രമേ യൂസേഴ്സിന് കേൾക്കാൻ സാധിക്കൂ.'}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {customSongs
                          .filter(s => {
                            if (!searchSongQuery.trim()) return true;
                            const q = searchSongQuery.toLowerCase();
                            return (
                              s.titleMl.toLowerCase().includes(q) ||
                              s.titleEn.toLowerCase().includes(q) ||
                              s.munshid.toLowerCase().includes(q) ||
                              (s.fileName && s.fileName.toLowerCase().includes(q))
                            );
                          })
                          .map((song) => {
                          const isThisPlaying = isPlaying && currentPlayingSong?.id === song.id;

                          return (
                            <div
                              key={song.id}
                              className={`p-3 rounded-xl sm:rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-3 ${
                                isNightMode
                                  ? (isThisPlaying ? 'bg-[#1B2D1D] border-2 border-[#D4AF37]' : 'bg-[#101911] border-[#253D27] hover:border-[#8A9A5B]')
                                  : (isThisPlaying ? 'bg-[#F4F1E9] border-2 border-[#2D4A2D]' : 'bg-white border-[#E5E0D5] hover:border-[#8A9A5B]')
                              }`}
                            >
                              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                                {/* Tune to song button */}
                                <button
                                  onClick={() => onPlaySong(song)}
                                  className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center transition-transform hover:scale-105 cursor-pointer ${
                                    isThisPlaying ? 'bg-[#2D4A2D] text-white' : 'bg-black/10 hover:bg-[#2D4A2D] text-current hover:text-white border border-black/10'
                                  }`}
                                  title={isThisPlaying ? 'ഇപ്പോൾ പ്ലേ ചെയ്യുന്നു' : 'ഈ ഗാനം കേൾക്കുക (Tune In)'}
                                >
                                  {isThisPlaying ? (
                                    <span className="relative flex h-2 w-2">
                                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#8A9A5B] opacity-75"></span>
                                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#D4AF37]"></span>
                                    </span>
                                  ) : (
                                    <Radio className="w-3.5 h-3.5 text-current" />
                                  )}
                                </button>

                                <div className="min-w-0">
                                  <h5 className="text-xs sm:text-sm font-bold truncate">
                                    {isEnglish ? song.titleEn : song.titleMl}
                                  </h5>
                                  <div className={`flex items-center gap-1.5 text-[10px] sm:text-[11px] truncate mt-0.5 flex-wrap ${isNightMode ? 'text-white/60' : 'text-[#5C6B57]'}`}>
                                    <span>{song.munshid}</span>
                                    <span>•</span>
                                    <span className="font-mono">{song.durationFormatted}</span>
                                    {song.fileName && (
                                      <>
                                        <span>•</span>
                                        <span className="bg-black/10 dark:bg-white/10 px-1.5 py-0.2 rounded-md font-mono text-[9px]">
                                          📁 {song.fileName}
                                        </span>
                                      </>
                                    )}
                                    {song.fileSizeFormatted && (
                                      <>
                                        <span>•</span>
                                        <span>{song.fileSizeFormatted}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Action buttons */}
                              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                                <button
                                  onClick={() => handleOpenEdit(song)}
                                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${
                                    isNightMode 
                                      ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white' 
                                      : 'bg-[#F4F1E9] hover:bg-[#EAE5D9] text-[#2D4A2D] border-[#E5E0D5]'
                                  }`}
                                  title="വിവരങ്ങൾ മാറ്റുക"
                                >
                                  <Edit3 className="w-3 h-3 text-[#8A9A5B]" />
                                  <span>{isEnglish ? 'Edit' : 'എഡിറ്റ്'}</span>
                                </button>

                                <button
                                  onClick={() => handleDeleteSong(song.id, song.titleMl)}
                                  className="p-1 rounded-full text-red-500 hover:bg-red-500/20 transition-colors cursor-pointer"
                                  title="ഡിലീറ്റ് ചെയ്യുക"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* TAB 2: LISTENER SONG REQUESTS & SUBMISSIONS */}
              {activeTab === 'requests' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm sm:text-base font-bold flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-[#D4AF37]" />
                        <span>{isEnglish ? 'Listener Song Requests & Submissions' : 'ശ്രോതാക്കൾ അയച്ച ഗാനങ്ങൾ & അഭ്യർത്ഥനകൾ'}</span>
                      </h4>
                      <p className={`text-xs ${isNightMode ? 'text-white/60' : 'text-[#5C6B57]'}`}>
                        {isEnglish 
                          ? 'Review songs submitted by listeners. Preview audio and approve to add directly into live radio!' 
                          : 'ശ്രോതാക്കൾ ആവശ്യപ്പെട്ട ഗാനങ്ങൾ കേട്ടുനോക്കി ഒറ്റ ക്ലിക്കിൽ റേഡിയോ പ്ലേലിസ്റ്റിലേക്ക് മാറ്റാം.'}
                      </p>
                    </div>
                  </div>

                  {songRequests.length === 0 ? (
                    <div 
                      className={`text-center py-12 px-4 rounded-xl sm:rounded-2xl border ${
                        isNightMode ? 'bg-[#101911] border-[#253D27]' : 'bg-white border-[#E5E0D5]'
                      }`}
                    >
                      <Inbox className="w-10 h-10 text-[#8A9A5B] mx-auto mb-2 opacity-70" />
                      <h5 className="text-sm font-bold">
                        {isEnglish ? 'No song requests received yet' : 'ഇതുവരെ ഗാന അഭ്യർത്ഥനകൾ ലഭിച്ചിട്ടില്ല'}
                      </h5>
                      <p className={`text-xs mt-1 max-w-sm mx-auto ${isNightMode ? 'text-white/60' : 'text-[#5C6B57]'}`}>
                        {isEnglish 
                          ? 'When listeners request or upload songs via the "Request Song" button, they will appear here.' 
                          : 'ഉപയോക്താക്കൾ "ഗാനം ആവശ്യപ്പെടുക" വഴി പാട്ടുകൾ അയക്കുമ്പോൾ ഇവിടെ കാണാവുന്നതാണ്.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {songRequests.map((req) => {
                        const isThisPreviewing = previewingRequestId === req.id && isPlayingPreview;

                        return (
                          <div
                            key={req.id}
                            className={`p-4 rounded-xl sm:rounded-2xl border transition-all space-y-3 ${
                              req.status === 'approved'
                                ? (isNightMode ? 'bg-emerald-950/20 border-emerald-500/30 opacity-75' : 'bg-emerald-50 border-emerald-200 opacity-75')
                                : (isNightMode ? 'bg-[#101911] border-[#253D27]' : 'bg-white border-[#E5E0D5] shadow-xs')
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-2 border-b border-black/10">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-xs sm:text-sm text-[#D4AF37] flex items-center gap-1.5">
                                  <Music2 className="w-4 h-4 text-[#8A9A5B]" />
                                  <span>{req.songTitle}</span>
                                </span>
                                {req.munshid && (
                                  <span className={`text-xs ${isNightMode ? 'text-white/60' : 'text-[#5C6B57]'}`}>
                                    (മുൻഷിദ്: {req.munshid})
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 text-xs">
                                {req.status === 'approved' ? (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center gap-1">
                                    <CheckCircle className="w-3 h-3" />
                                    <span>{isEnglish ? 'Approved' : 'അംഗീകരിച്ചു'}</span>
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-bold">
                                    {isEnglish ? 'Pending Review' : 'പരിശോധനയിൽ'}
                                  </span>
                                )}

                                <span className={`text-[10px] ${isNightMode ? 'text-white/40' : 'text-[#8A9A5B]'}`}>
                                  {new Date(req.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                            </div>

                            {/* Details from user */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              <div className="flex items-center gap-1.5">
                                <UserIcon className="w-3.5 h-3.5 text-[#8A9A5B]" />
                                <span>{isEnglish ? 'Requester:' : 'ആവശ്യപ്പെട്ടത്:'} <strong>{req.requesterName}</strong></span>
                              </div>

                              {req.requesterContact && (
                                <div className="flex items-center gap-1.5">
                                  <Phone className="w-3.5 h-3.5 text-[#8A9A5B]" />
                                  <span>{isEnglish ? 'Contact:' : 'ഫോൺ:'} <a href={`tel:${req.requesterContact}`} className="underline text-[#8A9A5B]">{req.requesterContact}</a></span>
                                </div>
                              )}
                            </div>

                            {req.message && (
                              <div className={`p-2 rounded-lg text-xs italic ${isNightMode ? 'bg-[#152216] text-[#A3B899]' : 'bg-[#F4F1E9] text-[#4A5D45]'}`}>
                                "{req.message}"
                              </div>
                            )}

                            {/* Attached Audio File & Actions */}
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 pt-1">
                              <div className="flex items-center gap-2">
                                {req.hasAudioFile ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleTogglePreviewAudio(req)}
                                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#8A9A5B] hover:bg-[#78884d] text-white text-xs font-bold shadow-xs transition-transform active:scale-95 cursor-pointer"
                                    >
                                      {isThisPreviewing ? (
                                        <>
                                          <Pause className="w-3.5 h-3.5" />
                                          <span>{isEnglish ? 'Pause Audio' : 'ഓഡിയോ നിർത്തുക'}</span>
                                        </>
                                      ) : (
                                        <>
                                          <Play className="w-3.5 h-3.5 fill-current" />
                                          <span>{isEnglish ? 'Preview Audio' : 'ഓഡിയോ കേൾക്കുക'}</span>
                                        </>
                                      )}
                                    </button>
                                    <span className={`text-[11px] ${isNightMode ? 'text-white/60' : 'text-[#5C6B57]'}`}>
                                      {req.fileName} ({req.fileSizeFormatted})
                                    </span>
                                  </>
                                ) : (
                                  <span className={`text-xs italic ${isNightMode ? 'text-white/40' : 'text-[#8A9A5B]'}`}>
                                    {isEnglish ? 'No audio file attached (Title suggestion only)' : 'ഓഡിയോ ഫയൽ ചേർത്തിട്ടില്ല (പേര് മാത്രം)'}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 self-end sm:self-center">
                                {req.status !== 'approved' && (
                                  <button
                                    onClick={() => handleApproveSongRequest(req)}
                                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2D4A2D] hover:bg-[#1E331E] text-white text-xs font-bold shadow-xs transition-all hover:scale-105 active:scale-95 cursor-pointer"
                                    title="അംഗീകരിച്ച് റേഡിയോ പ്ലേലിസ്റ്റിൽ ചേർക്കുക"
                                  >
                                    <CheckCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
                                    <span>{isEnglish ? 'Approve & Add to Radio' : 'റേഡിയോയിൽ ചേർക്കുക'}</span>
                                  </button>
                                )}

                                <button
                                  onClick={() => handleDeleteRequest(req.id)}
                                  className="p-1.5 rounded-full text-red-500 hover:bg-red-500/20 transition-colors cursor-pointer"
                                  title="ഡിലീറ്റ് ചെയ്യുക"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: WHATSAPP GROUP AUTO-SYNC (ADMIN ONLY) */}
              {activeTab === 'whatsapp_sync' && (
                <div className="space-y-5 animate-fadeIn">
                  
                  {/* Linked Group Banner */}
                  <div className={`p-4 sm:p-5 rounded-2xl border transition-all relative overflow-hidden ${
                    isNightMode
                      ? 'bg-gradient-to-r from-[#0F2414] via-[#142D1A] to-[#0A1A0E] border-[#254A2B]'
                      : 'bg-gradient-to-r from-[#F0FAF1] via-[#E6F7E8] to-[#DDF3DF] border-[#BCE4C2]'
                  }`}>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 relative z-10">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-lg shadow-[#25D366]/30">
                          <MessageCircle className="w-7 h-7 fill-current" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/40 flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-[#25D366] animate-pulse"></span>
                              <span>നിങ്ങളുടെ വാട്സാപ്പ് ഗ്രൂപ്പ് ലിങ്ക് ചെയ്തു</span>
                            </span>
                            <span className="text-xs font-bold text-[#8A9A5B] hidden sm:inline">
                              Admin: {ADMIN_EMAIL}
                            </span>
                          </div>
                          <h4 className="text-sm sm:text-base font-extrabold mt-0.5">
                            {syncConfig.groupName || 'Madh Songs WhatsApp Group'}
                          </h4>
                          <p className={`text-xs mt-0.5 truncate max-w-md ${isNightMode ? 'text-[#A3C9A8]' : 'text-[#3E6544]'}`}>
                            ഗ്രൂപ്പ് ലിങ്ക്: <a href="https://chat.whatsapp.com/B8YkyKSTKkrADIUBBjzWws" target="_blank" rel="noopener noreferrer" className="underline font-mono text-xs">{syncConfig.groupInviteUrl || 'https://chat.whatsapp.com/B8YkyKSTKkrADIUBBjzWws'}</a>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <button
                          onClick={handleToggleAutoApprove}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            syncConfig.autoApproveToLive
                              ? 'bg-[#25D366] text-white border-[#25D366]'
                              : (isNightMode ? 'bg-[#152216] text-white/60 border-white/10' : 'bg-white text-[#5C6B57] border-[#E5E0D5]')
                          }`}
                          title="വാട്സാപ്പിൽ വരുന്ന ഗാനങ്ങൾ നേരിട്ട് റേഡിയോ ലൈവ് സ്ട്രീമിലേക്ക് മാറ്റുക"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>{syncConfig.autoApproveToLive ? 'ഓട്ടോ-ലൈവ്: ഓൺ' : 'ഓട്ടോ-ലൈവ്: ഓഫ്'}</span>
                        </button>

                        <a
                          href="https://chat.whatsapp.com/B8YkyKSTKkrADIUBBjzWws"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-full bg-white/80 dark:bg-black/40 hover:scale-105 transition-transform"
                          title="ഗ്രൂപ്പ് തുറക്കുക"
                        >
                          <ExternalLink className="w-4 h-4 text-[#25D366]" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Method 1: Instant Drag & Drop or Select from WhatsApp */}
                  <div className={`p-4 sm:p-5 rounded-2xl border space-y-4 ${
                    isNightMode ? 'bg-[#101911] border-[#253D27]' : 'bg-white border-[#E5E0D5] shadow-xs'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#25D366]/20 text-[#25D366] flex items-center justify-center font-bold text-xs">
                          1
                        </div>
                        <div>
                          <h5 className="text-sm font-bold flex items-center gap-1.5">
                            <span>വാട്സാപ്പ് ഓഡിയോ ഡ്രോപ്പ് & ഫാസ്റ്റ് സിങ്ക്</span>
                            <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-[#8A9A5B]/20 text-[#8A9A5B]">തത്സമയം</span>
                          </h5>
                          <p className={`text-xs ${isNightMode ? 'text-white/60' : 'text-[#5C6B57]'}`}>
                            നിങ്ങളുടെ വാട്സാപ്പ് ഗ്രൂപ്പിൽ ഇട്ടതോ ഫോർവേഡ് ചെയ്തതോ ആയ ഏത് ഓഡിയോ ഫയലുകളും സെലക്ട് ചെയ്യുക.
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => waFileInputRef.current?.click()}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold shadow-xs transition-all hover:scale-105 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>ഓഡിയോകൾ തിരഞ്ഞെടുക്കുക</span>
                      </button>
                      <input
                        ref={waFileInputRef}
                        type="file"
                        accept="audio/*,.opus,.ogg,.mp3,.m4a,.wav,.aac,.webm"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            handleSelectWaAudioFiles(e.target.files);
                          }
                        }}
                      />
                    </div>

                    {/* Staged files box */}
                    {stagedWaFiles.length > 0 ? (
                      <div className="space-y-3 pt-2">
                        <div className={`p-3 rounded-xl border max-h-56 overflow-y-auto space-y-2 ${
                          isNightMode ? 'bg-[#152216] border-[#253D27]' : 'bg-[#F9F7F2] border-[#E5E0D5]'
                        }`}>
                          {stagedWaFiles.map((staged, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-black/10 dark:bg-white/5">
                              <div className="flex items-center gap-2 min-w-0">
                                <FileAudio className="w-4 h-4 text-[#25D366] shrink-0" />
                                <div className="min-w-0">
                                  <input
                                    type="text"
                                    value={staged.cleanTitle}
                                    onChange={(e) => {
                                      const updated = [...stagedWaFiles];
                                      updated[idx].cleanTitle = e.target.value;
                                      setStagedWaFiles(updated);
                                    }}
                                    className="text-xs font-bold bg-transparent border-b border-dashed border-gray-400 focus:outline-none w-full truncate"
                                  />
                                  <span className={`text-[10px] ${isNightMode ? 'text-white/40' : 'text-gray-500'}`}>
                                    {staged.file.name} • {staged.durationFormatted}
                                  </span>
                                </div>
                              </div>

                              <button
                                onClick={() => {
                                  setStagedWaFiles(prev => prev.filter((_, i) => i !== idx));
                                }}
                                className="p-1 rounded-full text-red-500 hover:bg-red-500/20"
                                title="ഒഴിവാക്കുക"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-xs font-bold text-[#8A9A5B]">
                            {stagedWaFiles.length} ഫയലുകൾ സിങ്ക് ചെയ്യാൻ തയ്യാർ
                          </span>

                          <button
                            onClick={handleSyncStagedWaFiles}
                            disabled={isWaSyncing}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#20ba59] disabled:opacity-50 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-[#25D366]/30 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                          >
                            <Sparkles className="w-4 h-4" />
                            <span>{isWaSyncing ? waSyncProgress || 'സിങ്ക് ചെയ്യുന്നു...' : 'ലൈവ് റേഡിയോയിലേക്ക് സിങ്ക് ചെയ്യുക'}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div 
                        onClick={() => waFileInputRef.current?.click()}
                        className={`p-6 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors ${
                          isNightMode 
                            ? 'border-[#253D27] hover:border-[#25D366] hover:bg-[#25D366]/5' 
                            : 'border-[#D5CFBF] hover:border-[#25D366] hover:bg-[#25D366]/5'
                        }`}
                      >
                        <FileAudio className="w-8 h-8 text-[#25D366] mx-auto mb-1.5 opacity-80" />
                        <p className="text-xs font-bold">
                          വാട്സാപ്പിൽ നിന്നുള്ള ഓഡിയോ ഫയലുകൾ ഇവിടെ ക്ലിക്ക് ചെയ്ത് തിരഞ്ഞെടുക്കുക
                        </p>
                        <p className={`text-[10px] mt-0.5 ${isNightMode ? 'text-white/40' : 'text-gray-500'}`}>
                          .opus, .ogg, .mp3, .m4a, .wav അല്ലെങ്കിൽ WhatsApp Voice Notes
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Method 2: 24/7 Live Webhook / WhatsApp Bot Auto-Bridge */}
                  <div className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${
                    isNightMode ? 'bg-[#101911] border-[#253D27]' : 'bg-white border-[#E5E0D5] shadow-xs'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] flex items-center justify-center font-bold text-xs">
                          2
                        </div>
                        <div>
                          <h5 className="text-sm font-bold flex items-center gap-1.5">
                            <Bot className="w-4 h-4 text-[#25D366]" />
                            <span>24/7 ഓട്ടോമാറ്റിക് വാട്സാപ്പ് ബോട്ട് & വെബ്‌ഹുക്ക് ഗേറ്റ്‌വേ</span>
                          </h5>
                          <p className={`text-xs ${isNightMode ? 'text-white/60' : 'text-[#5C6B57]'}`}>
                            ഗ്രൂപ്പിൽ നിങ്ങൾ ഒരു പാട്ടിടുമ്പോൾ തനിയെ ഈ റേഡിയോയിലേക്ക് അപ്‌ലോഡ് ചെയ്യാൻ ബോട്ട് കണക്ട് ചെയ്യാം.
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={handleTestWaSyncWebhook}
                        disabled={isWaSyncing}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#128C7E]/20 hover:bg-[#128C7E]/30 text-[#128C7E] dark:text-[#25D366] border border-[#25D366]/40 text-xs font-bold transition-all cursor-pointer hover:scale-105"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>ടെസ്റ്റ് ഓഡിയോ സിങ്ക് (Test Sync)</span>
                      </button>
                    </div>

                    <div className={`p-3 rounded-xl border font-mono text-[11px] space-y-1.5 ${
                      isNightMode ? 'bg-[#0B140D] border-[#253D27] text-[#A3C9A8]' : 'bg-[#F4F8F4] border-[#CCE0CD] text-[#1D4A23]'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-[#25D366]">Webhook URL:</span>
                        <button
                          onClick={() => {
                            const url = `${window.location.origin}/api/whatsapp-webhook?group=B8YkyKSTKkrADIUBBjzWws&secret=${syncConfig.webhookSecret}`;
                            navigator.clipboard.writeText(url);
                            setCopiedKey('url');
                            setTimeout(() => setCopiedKey(null), 2000);
                          }}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-[#25D366]/20 text-[#25D366] font-bold hover:bg-[#25D366]/30 flex items-center gap-1 cursor-pointer"
                        >
                          {copiedKey === 'url' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedKey === 'url' ? 'കോപ്പി ചെയ്തു' : 'കോപ്പി ചെയ്യുക'}</span>
                        </button>
                      </div>
                      <p className="truncate select-all bg-black/20 p-1.5 rounded">
                        {typeof window !== 'undefined' ? window.location.origin : ''}/api/whatsapp-webhook?group=B8YkyKSTKkrADIUBBjzWws&secret={syncConfig.webhookSecret}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className={`p-2.5 rounded-xl border ${isNightMode ? 'bg-[#152216] border-[#253D27]' : 'bg-[#FAF8F5] border-[#E5E0D5]'}`}>
                        <div className="font-bold text-[11px] text-[#8A9A5B] mb-0.5">ബോട്ട് ഇന്റഗ്രേഷൻ (Make / Zapier / Baileys):</div>
                        <p className={`text-[10px] leading-relaxed ${isNightMode ? 'text-white/60' : 'text-gray-600'}`}>
                          ഗ്രൂപ്പിൽ മെസേജ് വരുമ്പോൾ ഓഡിയോ ബഫറും ഫയൽ നെയിമും മുകളിലുള്ള Webhook URL-ലേക്ക് POST ചെയ്യുക. തനിയെ റേഡിയോയിൽ സംപ്രേഷണം ആരംഭിക്കും.
                        </p>
                      </div>

                      <div className={`p-2.5 rounded-xl border ${isNightMode ? 'bg-[#152216] border-[#253D27]' : 'bg-[#FAF8F5] border-[#E5E0D5]'}`}>
                        <div className="font-bold text-[11px] text-[#8A9A5B] mb-0.5">ഫോണിൽ നിന്നുള്ള 1-ടാപ്പ് ഷെയർ:</div>
                        <p className={`text-[10px] leading-relaxed ${isNightMode ? 'text-white/60' : 'text-gray-600'}`}>
                          വാട്സാപ്പിൽ പാട്ട് ഗ്രൂപ്പിൽ അയച്ച ശേഷം, ആ ഓഡിയോ സെലക്ട് ചെയ്ത് "Share" അമർത്തി ഈ ആപ്പ് തിരഞ്ഞെടുക്കുക. നിമിഷങ്ങൾക്കകം റേഡിയോയിൽ വരും.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Synced Songs from WhatsApp list */}
                  <div className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${
                    isNightMode ? 'bg-[#101911] border-[#253D27]' : 'bg-white border-[#E5E0D5] shadow-xs'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MessageCircle className="w-4 h-4 text-[#25D366]" />
                        <h5 className="text-sm font-bold">
                          വാട്സാപ്പിൽ നിന്ന് സിങ്ക് ചെയ്ത ഗാനങ്ങൾ ({whatsappSyncedSongs.length})
                        </h5>
                      </div>
                    </div>

                    {whatsappSyncedSongs.length === 0 ? (
                      <div className="text-center py-6 text-xs text-gray-500">
                        ഇതുവരെ വാട്സാപ്പ് ഗ്രൂപ്പിൽ നിന്ന് ഗാനങ്ങൾ സിങ്ക് ചെയ്തിട്ടില്ല. മുകളിലെ ഓപ്ഷൻ 1 വഴിയോ ബോട്ട് വഴിയോ സിങ്ക് ചെയ്യാവുന്നതാണ്.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {whatsappSyncedSongs.map((song) => {
                          const isThisPlaying = currentPlayingSong?.id === song.id && isPlaying;
                          return (
                            <div
                              key={song.id}
                              className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                                isNightMode ? 'bg-[#152216] border-[#253D27]' : 'bg-[#F9F7F2] border-[#E5E0D5]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <button
                                  onClick={() => onPlaySong(song)}
                                  className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-transform"
                                >
                                  {isThisPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
                                </button>
                                <div className="min-w-0">
                                  <h6 className="text-xs font-bold truncate text-[#D4AF37]">{song.titleMl}</h6>
                                  <p className={`text-[10px] ${isNightMode ? 'text-white/40' : 'text-gray-500'}`}>
                                    {song.durationFormatted} • {song.fileName || 'WhatsApp Audio'}
                                  </p>
                                </div>
                              </div>

                              <button
                                onClick={() => handleDeleteSong(song.id, song.titleMl)}
                                className="p-1.5 text-red-500 hover:bg-red-500/20 rounded-full cursor-pointer"
                                title="നീക്കം ചെയ്യുക"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                </div>
              )}
            </>
          )}

        </div>

        {/* Modal Footer */}
        <div 
          className={`p-3 sm:p-4 border-t flex flex-col sm:flex-row items-center justify-between gap-2 text-xs ${
            isNightMode ? 'border-[#253D27] bg-[#121D13] text-[#A3B899]' : 'border-[#E5E0D5] bg-[#F4F1E9] text-[#5C6B57]'
          }`}
        >
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs">
            <Cloud className="w-4 h-4 text-[#8A9A5B]" />
            <span>
              {isEnglish 
                ? `Only songs uploaded by Admin (${ADMIN_EMAIL}) are played for all visitors.` 
                : `അഡ്മിൻ (${ADMIN_EMAIL}) അപ്‌ലോഡ് ചെയ്യുന്ന ഗാനങ്ങൾ മാത്രമാണ് ഉപയോക്താക്കൾക്ക് ലഭ്യമാകുന്നത്.`}
            </span>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-1.5 sm:py-2 rounded-full bg-[#2D4A2D] text-white font-bold hover:bg-[#1E331E] transition-colors cursor-pointer text-xs"
          >
            {isEnglish ? 'Close' : 'അടയ്ക്കുക'}
          </button>
        </div>

      </div>
    </div>
  );
};
