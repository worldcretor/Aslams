import React, { useState } from 'react';
import { Song } from '../types';
import { X, Copy, Check, Type } from 'lucide-react';

interface LyricsModalProps {
  song: Song | null;
  currentTime: number;
  isOpen: boolean;
  onClose: () => void;
  isEnglish: boolean;
}

export const LyricsModal: React.FC<LyricsModalProps> = ({
  song,
  currentTime,
  isOpen,
  onClose,
  isEnglish
}) => {
  const [showManglish, setShowManglish] = useState(false);
  const [fontSizeLevel, setFontSizeLevel] = useState<number>(1);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'lyrics' | 'meaning'>('lyrics');

  if (!isOpen || !song) return null;

  const fontClasses = [
    'text-sm leading-relaxed',
    'text-base sm:text-lg leading-loose',
    'text-lg sm:text-xl leading-loose',
    'text-xl sm:text-2xl leading-loose font-medium'
  ];

  const handleCopyLyrics = () => {
    const textToCopy = (song.lyrics || []).map(l => (showManglish ? `${l.ml}\n(${l.en})` : l.ml)).join('\n\n');
    navigator.clipboard.writeText(`${song.titleMl} (${song.titleEn})\n\n${textToCopy}\n\n— Madh Madeena`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="animate-modal-enter relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 py-5 border-b flex items-start justify-between gap-4"
          style={{ borderColor: 'var(--border-muted)' }}
        >
          <div className="min-w-0">
            <h3 className="font-display text-2xl font-semibold leading-tight truncate">
              {isEnglish ? song.titleEn : song.titleMl}
            </h3>
            <p className="text-xs sm:text-sm mt-1 truncate" style={{ color: 'var(--text-secondary)' }}>
              {isEnglish ? song.munshidEn : song.munshid}
            </p>
          </div>
          <button
            id="btn-close-lyrics-modal"
            type="button"
            onClick={onClose}
            aria-label="Close lyrics"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Utility Toolbar */}
        <div
          className="px-6 py-3 border-b flex flex-wrap items-center justify-between gap-3 text-xs"
          style={{
            borderColor: 'var(--border-muted)',
            backgroundColor: 'var(--bg-surface)'
          }}
        >
          {/* Segmented Tabs */}
          <div
            className="inline-flex items-center p-1 rounded-full border"
            style={{ borderColor: 'var(--border-muted)', backgroundColor: 'var(--bg-inset)' }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('lyrics')}
              className="px-4 py-1.5 rounded-full font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor: activeTab === 'lyrics' ? 'var(--accent-primary)' : 'transparent',
                color: activeTab === 'lyrics' ? 'var(--accent-ink)' : 'var(--text-secondary)'
              }}
            >
              {isEnglish ? 'Lyrics' : 'വരികൾ'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('meaning')}
              className="px-4 py-1.5 rounded-full font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor: activeTab === 'meaning' ? 'var(--accent-primary)' : 'transparent',
                color: activeTab === 'meaning' ? 'var(--accent-ink)' : 'var(--text-secondary)'
              }}
            >
              {isEnglish ? 'Meaning' : 'അർത്ഥം'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'lyrics' && (
              <button
                type="button"
                onClick={() => setShowManglish(!showManglish)}
                className="px-3.5 py-1.5 rounded-full border font-medium transition-colors cursor-pointer"
                style={{
                  borderColor: showManglish ? 'var(--border-strong)' : 'var(--border-muted)',
                  color: showManglish ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  backgroundColor: showManglish ? 'var(--accent-soft)' : 'transparent'
                }}
              >
                {showManglish ? 'Manglish On' : 'Manglish'}
              </button>
            )}

            <div
              className="inline-flex items-center gap-1 border rounded-full px-2.5 py-1"
              style={{ borderColor: 'var(--border-muted)', color: 'var(--text-secondary)' }}
            >
              <Type className="w-3.5 h-3.5 opacity-70" />
              <button
                type="button"
                onClick={() => setFontSizeLevel(Math.max(0, fontSizeLevel - 1))}
                className="px-1.5 font-semibold hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Decrease font size"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => setFontSizeLevel(Math.min(3, fontSizeLevel + 1))}
                className="px-1.5 font-semibold hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Increase font size"
              >
                +
              </button>
            </div>

            <button
              id="btn-copy-lyrics"
              type="button"
              onClick={handleCopyLyrics}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border font-medium transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ borderColor: 'var(--border-muted)', color: 'var(--text-primary)' }}
            >
              {copied ? <Check className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? (isEnglish ? 'Copied' : 'പകർത്തി') : (isEnglish ? 'Copy' : 'കോപ്പി')}</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-8 space-y-6">
          <p
            className="text-center font-arabic text-xl sm:text-2xl pb-6 border-b"
            style={{ color: 'var(--accent-primary)', borderColor: 'var(--border-muted)' }}
            dir="rtl"
          >
            {song.arabicPraiseText || 'اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِ سَيِّدِنَا مُحَمَّدٍ'}
          </p>

          {activeTab === 'lyrics' ? (
            <div className="space-y-4 text-center">
              {(song.lyrics || []).map((line, idx) => {
                const isLineActive =
                  typeof line.timeSec === 'number' &&
                  currentTime >= line.timeSec &&
                  (idx === (song.lyrics || []).length - 1 || currentTime < ((song.lyrics || [])[idx + 1]?.timeSec || 9999));

                return (
                  <div
                    key={idx}
                    className="py-2 px-4 rounded-2xl transition-colors"
                    style={{
                      backgroundColor: isLineActive ? 'var(--accent-soft)' : 'transparent',
                      color: isLineActive ? 'var(--accent-primary)' : 'var(--text-primary)'
                    }}
                  >
                    <p className={fontClasses[fontSizeLevel]}>{line.ml}</p>
                    {showManglish && line.en && (
                      <p className="text-xs sm:text-sm mt-1 italic" style={{ color: 'var(--text-secondary)' }}>
                        {line.en}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-6 max-w-xl mx-auto">
              <div className="space-y-2">
                <h4 className="font-display text-xl font-semibold">
                  {isEnglish ? 'Spiritual Essence' : 'ആത്മീയ അർത്ഥവും പൊരുളും'}
                </h4>
                <p className="text-sm sm:text-base leading-relaxed font-manjari" style={{ color: 'var(--text-secondary)' }}>
                  {isEnglish ? song.spiritualMeaningEn : song.spiritualMeaning}
                </p>
              </div>
              <div
                className="pt-5 border-t flex flex-wrap gap-x-4 gap-y-2 text-xs"
                style={{ borderColor: 'var(--border-muted)', color: 'var(--text-muted)' }}
              >
                <span>{song.category}</span>
                {song.scaleType && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Maqam {song.scaleType}</span>
                  </>
                )}
                {song.tempoBpm && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{song.tempoBpm} BPM</span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
