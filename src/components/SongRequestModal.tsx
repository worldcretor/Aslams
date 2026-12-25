import React, { useState, useRef } from 'react';
import { 
  X, 
  Send, 
  Music, 
  Upload, 
  MessageSquare, 
  User, 
  Phone, 
  CheckCircle, 
  Sparkles, 
  Share2, 
  AlertCircle,
  FileAudio,
  Loader2
} from 'lucide-react';
import { SongRequest } from '../types';
import { saveSongRequestToCloud } from '../services/firebase';

interface SongRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEnglish: boolean;
  isNightMode?: boolean;
}

export const SongRequestModal: React.FC<SongRequestModalProps> = ({
  isOpen,
  onClose,
  isEnglish,
  isNightMode = false,
}) => {
  const [requesterName, setRequesterName] = useState('');
  const [requesterContact, setRequesterContact] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [munshid, setMunshid] = useState('');
  const [message, setMessage] = useState('');
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSubmittedSuccess, setIsSubmittedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      // Check file size (limit 25MB)
      if (file.size > 25 * 1024 * 1024) {
        setErrorMessage(
          isEnglish 
            ? 'Audio file size exceeds 25MB limit. Please choose a smaller file.' 
            : 'ഫയൽ സൈസ് 25MB-യിൽ കൂടുതലാണ്. ചെറിയ ഫയൽ തിരഞ്ഞെടുക്കുക.'
        );
        return;
      }
      setSelectedFile(file);
      setErrorMessage(null);

      // Pre-fill song title if empty
      if (!songTitle) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
        setSongTitle(cleanName);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!songTitle.trim()) {
      setErrorMessage(isEnglish ? 'Please enter the song title' : 'ദയവായി ഗാനത്തിന്റെ പേര് നൽകുക');
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(10);
    setErrorMessage(null);

    try {
      const requestId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      
      const newRequest: SongRequest = {
        id: requestId,
        requesterName: requesterName.trim() || (isEnglish ? 'Anonymous Listener' : 'ശ്രോതാവ്'),
        requesterContact: requesterContact.trim(),
        songTitle: songTitle.trim(),
        munshid: munshid.trim(),
        message: message.trim(),
        createdAt: Date.now(),
        status: 'pending',
        hasAudioFile: !!selectedFile,
        fileName: selectedFile ? selectedFile.name : '',
        fileSizeFormatted: selectedFile ? `${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB` : '',
        durationSec: 180,
        durationFormatted: '03:00'
      };

      await saveSongRequestToCloud(newRequest, selectedFile, (prog) => {
        setUploadProgress(prog);
      });

      setIsSubmitting(false);
      setIsSubmittedSuccess(true);
    } catch (err: any) {
      console.error('Request submission failed:', err);
      setIsSubmitting(false);
      setErrorMessage(
        isEnglish 
          ? `Submission error: ${err?.message || 'Could not send request'}` 
          : `അയക്കുന്നതിൽ തടസ്സം: ${err?.message || 'വീണ്ടും ശ്രമിക്കുക'}`
      );
    }
  };

  const handleShareToWhatsApp = () => {
    const text = encodeURIComponent(
      `*മദ്ഹ് തരംഗം റേഡിയോ 24/7 - ഗാന സമർപ്പണം / Song Request*\n\n` +
      `👤 *ശ്രോതാവ് / Name:* ${requesterName || 'ശ്രോതാവ്'}\n` +
      (requesterContact ? `📞 *Contact:* ${requesterContact}\n` : '') +
      `🎵 *ഗാനം / Song Title:* ${songTitle || 'പുതിയ മദ്ഹ് ഗാനം'}\n` +
      (munshid ? `🎙️ *മുൻഷിദ് / Munshid:* ${munshid}\n` : '') +
      (message ? `💬 *സന്ദേശം / Message:* ${message}\n` : '') +
      `\n🔗 *റേഡിയോ ലിങ്ക്:* ${window.location.origin}\n` +
      `പ്രിയ അഡ്മിൻ, ഈ ഗാനം റേഡിയോ പ്ലേലിസ്റ്റിൽ ഉൾപ്പെടുത്തുമല്ലോ!`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleReset = () => {
    setSongTitle('');
    setMunshid('');
    setMessage('');
    setSelectedFile(null);
    setIsSubmittedSuccess(false);
    setErrorMessage(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className={`relative w-full max-w-xl max-h-[92vh] flex flex-col rounded-2xl sm:rounded-[32px] border shadow-2xl overflow-hidden transition-colors ${
          isNightMode 
            ? 'bg-[#152216] border-[#253D27] text-[#E8ECE6]' 
            : 'bg-[#FCFAF2] border-[#E5E0D5] text-[#2D4A2D]'
        }`}
      >
        {/* Header */}
        <div 
          className={`flex items-center justify-between px-5 sm:px-7 py-4 sm:py-5 border-b shrink-0 ${
            isNightMode ? 'border-[#253D27] bg-[#121D13]' : 'border-[#E5E0D5] bg-[#F4F1E9]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#2D4A2D] text-[#FCFAF2] flex items-center justify-center shadow-sm">
              <Music className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold font-serif">
                {isEnglish ? 'Request & Share a Song with Admin' : 'ഗാനം ആവശ്യപ്പെടുക / പങ്കിടുക'}
              </h2>
              <p className={`text-xs ${isNightMode ? 'text-[#A3B899]' : 'text-[#5C6B57]'}`}>
                {isEnglish 
                  ? 'Send your favorite Madh song or phone audio file to the Admin' 
                  : 'നിങ്ങളുടെ ഇഷ്ട മദ്ഹ് ഗാനമോ ഫോണിലെ ഓഡിയോ ഫയലോ അഡ്മിന് അയക്കൂ'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-full transition-colors cursor-pointer ${
              isNightMode ? 'hover:bg-white/10 text-white/70' : 'hover:bg-[#EAE5D9] text-[#2D4A2D]'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-7 overflow-y-auto space-y-5">
          {isSubmittedSuccess ? (
            <div className="py-6 flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shadow-lg">
                <CheckCircle className="w-9 h-9" />
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-bold text-emerald-400">
                  {isEnglish ? 'Song Request Received!' : 'ഗാന സമർപ്പണം അഡ്മിന് ലഭിച്ചു!'}
                </h3>
                <p className={`text-xs sm:text-sm max-w-md ${isNightMode ? 'text-[#B2C2A8]' : 'text-[#5C6B57]'}`}>
                  {isEnglish 
                    ? 'Thank you! The Admin will review your request and add it to the 24/7 Madh Radio stream.' 
                    : 'നന്ദി! അഡ്മിൻ താങ്കളുടെ ഗാനം പരിശോധിച്ച് റേഡിയോ പ്ലേലിസ്റ്റിൽ ഉൾപ്പെടുത്തുന്നതാണ്.'}
                </p>
              </div>

              {/* Share directly on WhatsApp too */}
              <div className="pt-3 flex flex-wrap items-center justify-center gap-3 w-full">
                <button
                  type="button"
                  onClick={handleShareToWhatsApp}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{isEnglish ? 'Share on WhatsApp' : 'വാട്സാപ്പിലും അറിയിക്കുക'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                    isNightMode 
                      ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white' 
                      : 'bg-[#F4F1E9] hover:bg-[#EAE5D9] border-[#E5E0D5] text-[#2D4A2D]'
                  }`}
                >
                  {isEnglish ? '+ Request Another Song' : '+ മറ്റൊരു ഗാനം കൂടി അയക്കുക'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {errorMessage && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* User Name & Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={`block text-xs font-bold mb-1.5 ${isNightMode ? 'text-[#D4AF37]' : 'text-[#2D4A2D]'}`}>
                    <span className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      <span>{isEnglish ? 'Your Name' : 'നിങ്ങളുടെ പേര്'}</span>
                    </span>
                  </label>
                  <input
                    type="text"
                    value={requesterName}
                    onChange={(e) => setRequesterName(e.target.value)}
                    placeholder={isEnglish ? 'e.g. Mohammed' : 'ഉദാ: മുഹമ്മദ്'}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors outline-hidden focus:ring-2 focus:ring-[#8A9A5B] ${
                      isNightMode 
                        ? 'bg-[#101911] border-[#253D27] text-white placeholder-white/40' 
                        : 'bg-white border-[#E5E0D5] text-[#2D4A2D] placeholder-[#A3B899]'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1.5 ${isNightMode ? 'text-[#D4AF37]' : 'text-[#2D4A2D]'}`}>
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{isEnglish ? 'WhatsApp / Phone (Optional)' : 'ഫോൺ / വാട്സാപ്പ് നമ്പർ (ഓപ്ഷണൽ)'}</span>
                    </span>
                  </label>
                  <input
                    type="text"
                    value={requesterContact}
                    onChange={(e) => setRequesterContact(e.target.value)}
                    placeholder={isEnglish ? 'e.g. +91 9876543210' : 'ഉദാ: +91 9876543210'}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors outline-hidden focus:ring-2 focus:ring-[#8A9A5B] ${
                      isNightMode 
                        ? 'bg-[#101911] border-[#253D27] text-white placeholder-white/40' 
                        : 'bg-white border-[#E5E0D5] text-[#2D4A2D] placeholder-[#A3B899]'
                    }`}
                  />
                </div>
              </div>

              {/* Song Title & Munshid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={`block text-xs font-bold mb-1.5 ${isNightMode ? 'text-[#D4AF37]' : 'text-[#2D4A2D]'}`}>
                    <span className="flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5" />
                      <span>{isEnglish ? 'Song / Baith Title *' : 'ഗാനത്തിന്റെ / ബൈത്തിന്റെ പേര് *'}</span>
                    </span>
                  </label>
                  <input
                    type="text"
                    required
                    value={songTitle}
                    onChange={(e) => setSongTitle(e.target.value)}
                    placeholder={isEnglish ? 'e.g. Qasida Burda / Ya Nabi Salam' : 'ഉദാ: യാ നബീ സലാം / ബുർദ'}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors outline-hidden focus:ring-2 focus:ring-[#8A9A5B] ${
                      isNightMode 
                        ? 'bg-[#101911] border-[#253D27] text-white placeholder-white/40' 
                        : 'bg-white border-[#E5E0D5] text-[#2D4A2D] placeholder-[#A3B899]'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1.5 ${isNightMode ? 'text-[#D4AF37]' : 'text-[#2D4A2D]'}`}>
                    <span className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      <span>{isEnglish ? 'Singer / Munshid (Optional)' : 'മുൻഷിദ് / ഗായകൻ (ഓപ്ഷണൽ)'}</span>
                    </span>
                  </label>
                  <input
                    type="text"
                    value={munshid}
                    onChange={(e) => setMunshid(e.target.value)}
                    placeholder={isEnglish ? 'e.g. Afsal / Sami Yusuf' : 'ഉദാ: അഫ്സൽ / സമീർ'}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors outline-hidden focus:ring-2 focus:ring-[#8A9A5B] ${
                      isNightMode 
                        ? 'bg-[#101911] border-[#253D27] text-white placeholder-white/40' 
                        : 'bg-white border-[#E5E0D5] text-[#2D4A2D] placeholder-[#A3B899]'
                    }`}
                  />
                </div>
              </div>

              {/* Attach Audio File From Phone */}
              <div>
                <label className={`block text-xs font-bold mb-1.5 ${isNightMode ? 'text-[#D4AF37]' : 'text-[#2D4A2D]'}`}>
                  <span className="flex items-center gap-1.5">
                    <FileAudio className="w-3.5 h-3.5" />
                    <span>{isEnglish ? 'Attach Song from Your Phone Files (MP3 / WAV / M4A)' : 'ഫോണിൽ നിന്നുള്ള ഓഡിയോ ഫയൽ ചേർക്കാം (MP3 / WAV)'}</span>
                  </span>
                </label>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
                  className="hidden"
                />

                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={`p-4 rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                    selectedFile 
                      ? (isNightMode ? 'border-emerald-500/60 bg-emerald-950/30' : 'border-emerald-500/60 bg-emerald-50/70')
                      : (isNightMode ? 'border-[#253D27] hover:border-[#D4AF37]/50 bg-black/20' : 'border-[#E5E0D5] hover:border-[#8A9A5B] bg-white/70')
                  }`}
                >
                  {selectedFile ? (
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                        <FileAudio className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <p className="text-xs sm:text-sm font-bold truncate max-w-xs">{selectedFile.name}</p>
                        <p className="text-[11px] text-emerald-400">
                          {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • {isEnglish ? 'Ready to upload' : 'അപ്‌ലോഡിന് തയ്യാർ'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <Upload className={`w-6 h-6 mb-1.5 ${isNightMode ? 'text-[#D4AF37]' : 'text-[#8A9A5B]'}`} />
                      <p className="text-xs sm:text-sm font-semibold">
                        {isEnglish ? 'Click to select audio from your phone' : 'ഫോണിലെ ഫയലുകളിൽ നിന്ന് ഓഡിയോ തിരഞ്ഞെടുക്കുക'}
                      </p>
                      <p className={`text-[10px] mt-0.5 ${isNightMode ? 'text-white/40' : 'text-[#8A9A5B]'}`}>
                        MP3, WAV, M4A, AAC (Max 25MB)
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Message / Dedication */}
              <div>
                <label className={`block text-xs font-bold mb-1.5 ${isNightMode ? 'text-[#D4AF37]' : 'text-[#2D4A2D]'}`}>
                  <span className="flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{isEnglish ? 'Message / Special Dedication (Optional)' : 'അഡ്മിനോടുള്ള സന്ദേശം / സമർപ്പണം'}</span>
                  </span>
                </label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={isEnglish ? 'e.g. Please play this beautiful naath during evening radio stream...' : 'ഉദാ: ഈ ഗാനം സായാഹ്ന റേഡിയോയിൽ ഉൾപ്പെടുത്തണമെന്ന് അഭ്യർത്ഥിക്കുന്നു...'}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors outline-hidden focus:ring-2 focus:ring-[#8A9A5B] ${
                    isNightMode 
                      ? 'bg-[#101911] border-[#253D27] text-white placeholder-white/40' 
                      : 'bg-white border-[#E5E0D5] text-[#2D4A2D] placeholder-[#A3B899]'
                  }`}
                />
              </div>

              {/* Progress Bar when uploading */}
              {isSubmitting && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{isEnglish ? 'Uploading to Admin...' : 'അഡ്മിനിലേക്ക് അപ്‌ലോഡ് ചെയ്യുന്നു...'}</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 bg-black/20 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[#8A9A5B] transition-all duration-300 rounded-full"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#2D4A2D] hover:bg-[#1E331E] text-white font-bold text-xs sm:text-sm shadow-md transition-all hover:scale-102 active:scale-98 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#D4AF37]" />
                      <span>{isEnglish ? 'Submitting...' : 'അയക്കുന്നു...'}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 text-[#D4AF37]" />
                      <span>{isEnglish ? 'Submit Song to Admin' : 'അഡ്മിന് അയക്കുക (Submit)'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleShareToWhatsApp}
                  className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-3 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                  title="വാട്സാപ്പിൽ നേരിട്ട് ഷെയർ ചെയ്യുക"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{isEnglish ? 'WhatsApp Share' : 'വാട്സാപ്പ്'}</span>
                </button>
              </div>

            </form>
          )}
        </div>

      </div>
    </div>
  );
};
