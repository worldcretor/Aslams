import React, { useState } from 'react';
import { Song } from '../types';
import {
  X,
  Copy,
  Check,
  MessageCircle,
  Send,
  ExternalLink,
  Smartphone,
  Share2
} from 'lucide-react';
import { WHATSAPP_GROUP_URL } from './WhatsAppGroupCard';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSong: Song | null;
  isEnglish: boolean;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  currentSong,
  isEnglish
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const getShareableUrl = () => {
    if (typeof window === 'undefined') return 'https://madhradio.app';
    let url = window.location.href.split('?')[0];
    if (url.includes('ais-dev-')) {
      url = url.replace('ais-dev-', 'ais-pre-');
    }
    return url;
  };

  const siteUrl = getShareableUrl();
  const songTitle = currentSong
    ? (isEnglish ? currentSong.titleEn : currentSong.titleMl)
    : (isEnglish ? 'Madh Madeena 24/7 Radio' : 'മദ്ഹ് മദീന റേഡിയോ 24/7');
  const munshidName = currentSong
    ? (isEnglish ? currentSong.munshidEn : currentSong.munshid)
    : '';

  const shareTextMl = `തിരുനബി മദ്ഹ് റേഡിയോ — 24/7\n\n24 മണിക്കൂറും വിശുദ്ധ മദ്ഹ് ഗാനങ്ങൾ, ബുർദ, മൻഖൂസ് മൗലിദ്, ബൈത്തുകൾ എന്നിവ തത്സമയം കേൾക്കൂ.\n${currentSong ? `ഇപ്പോൾ കേൾക്കുന്നത്: ${songTitle} (${munshidName})\n` : ''}\n${siteUrl}\n\nالصَّلَاةُ وَالسَّلَامُ عَلَيْكَ يَا رَسُولَ اللهِ`;

  const shareTextEn = `Madh Madeena — 24/7 Devotional Radio\n\nListen to continuous Malayalam Madh songs, Qaseedathul Burda, Moulid & Baiths.\n${currentSong ? `Now playing: ${songTitle} (${munshidName})\n` : ''}\n${siteUrl}\n\nAssalatu was-salamu alayka Ya Rasoolallah`;

  const finalShareText = isEnglish ? shareTextEn : shareTextMl;

  const handleCopy = async (textToCopy?: string) => {
    const text = textToCopy || siteUrl;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch (err) {
      console.error('Copy failed', err);
    }
  };

  const handleWhatsApp = () => {
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(finalShareText)}`, '_blank', 'noopener,noreferrer');
  };

  const handleTelegram = () => {
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(siteUrl)}&text=${encodeURIComponent(finalShareText)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Madh Madeena',
          text: finalShareText,
          url: siteUrl
        });
      } catch {}
    } else {
      handleCopy(finalShareText);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="animate-modal-enter relative w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 py-5 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border-muted)' }}
        >
          <div>
            <h3 className="font-display text-2xl font-semibold">
              {isEnglish ? 'Share Radio' : 'റേഡിയോ ഷെയർ ചെയ്യുക'}
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              {isEnglish ? 'Invite family and friends to listen live' : 'കുടുംബാംഗങ്ങൾക്കും സുഹൃത്തുക്കൾക്കും പങ്കുവെക്കൂ'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {currentSong && (
            <div
              className="pb-4 border-b space-y-0.5"
              style={{ borderColor: 'var(--border-muted)' }}
            >
              <span className="text-xs" style={{ color: 'var(--accent-primary)' }}>
                {isEnglish ? 'Now playing' : 'ഇപ്പോൾ കേൾക്കുന്നത്'}
              </span>
              <p className="text-sm font-semibold truncate">{songTitle}</p>
              <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{munshidName}</p>
            </div>
          )}

          {/* Share Channels */}
          <div className="grid grid-cols-3 gap-3">
            <button
              id="btn-share-whatsapp"
              type="button"
              onClick={handleWhatsApp}
              className="flex flex-col items-center gap-2 py-4 rounded-2xl border transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ borderColor: 'var(--border-muted)' }}
            >
              <MessageCircle className="w-5 h-5" style={{ color: 'var(--emerald-text)' }} />
              <span className="text-xs font-medium">WhatsApp</span>
            </button>

            <button
              id="btn-share-telegram"
              type="button"
              onClick={handleTelegram}
              className="flex flex-col items-center gap-2 py-4 rounded-2xl border transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ borderColor: 'var(--border-muted)' }}
            >
              <Send className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
              <span className="text-xs font-medium">Telegram</span>
            </button>

            <button
              id="btn-share-native-mobile"
              type="button"
              onClick={handleNativeShare}
              className="flex flex-col items-center gap-2 py-4 rounded-2xl border transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ borderColor: 'var(--border-muted)' }}
            >
              <Share2 className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
              <span className="text-xs font-medium">{isEnglish ? 'More Apps' : 'മറ്റു ആപ്പുകൾ'}</span>
            </button>
          </div>

          {/* Copy Public Link */}
          <div className="space-y-2">
            <label className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {isEnglish ? 'Public listener link' : 'പബ്ലിക് ലിങ്ക്'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={siteUrl}
                className="flex-1 h-11 px-4 rounded-full border text-xs font-mono-num select-all focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-muted)',
                  color: 'var(--text-secondary)'
                }}
              />
              <button
                type="button"
                onClick={() => handleCopy(siteUrl)}
                className="h-11 px-5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-ink)'
                }}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (isEnglish ? 'Copied' : 'പകർത്തി') : (isEnglish ? 'Copy' : 'കോപ്പി')}</span>
              </button>
            </div>
          </div>

          {/* Official WhatsApp Group Link */}
          <a
            id="btn-share-modal-join-wa"
            href={WHATSAPP_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-3 p-4 rounded-2xl border transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              backgroundColor: 'var(--emerald-soft)',
              borderColor: 'var(--border-subtle)'
            }}
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {isEnglish ? 'Join WhatsApp Community' : 'വാട്സ്ആപ്പ് ഗ്രൂപ്പിൽ ചേരുക'}
              </p>
              <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {isEnglish ? 'Daily Madh releases & updates' : 'പുതിയ മദ്ഹ് ഗാനങ്ങളും വരികളും ലഭിക്കാൻ'}
              </p>
            </div>
            <ExternalLink className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
          </a>

          {/* Copy Full Message */}
          <button
            type="button"
            onClick={() => handleCopy(finalShareText)}
            className="w-full h-11 rounded-full border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ borderColor: 'var(--border-muted)', color: 'var(--text-secondary)' }}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>{isEnglish ? 'Copy invitation message' : 'ക്ഷണ സന്ദേശം കോപ്പി ചെയ്യുക'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
