import React, { useState } from 'react';
import { X, Sliders, RotateCcw, Keyboard, Sparkles } from 'lucide-react';
import { EQ_LABELS, EQ_PRESETS } from '../services/audioEngine';

interface AudioStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEnglish: boolean;
  eqEnabled: boolean;
  eqGains: [number, number, number, number, number];
  activePresetId: string;
  hallAmbience: boolean;
  crossfadeEnabled: boolean;
  onToggleEq: (enabled: boolean) => void;
  onChangeBand: (index: number, db: number) => void;
  onSelectPreset: (presetId: string) => void;
  onToggleHallAmbience: (enabled: boolean) => void;
  onToggleCrossfade: (enabled: boolean) => void;
  onResetEq: () => void;
}

const SHORTCUTS = [
  { keys: 'Space', ml: 'പ്ലേ / പോസ്', en: 'Play / Pause' },
  { keys: '← / →', ml: '5 സെക്കൻഡ് പിന്നോട്ട് / മുന്നോട്ട്', en: 'Seek ±5 seconds' },
  { keys: '↑ / ↓', ml: 'ശബ്ദം കൂട്ടുക / കുറയ്ക്കുക', en: 'Volume up / down' },
  { keys: 'N / P', ml: 'അടുത്തത് / മുമ്പത്തെ ഗാനം', en: 'Next / Previous track' },
  { keys: 'M', ml: 'ശബ്ദം മ്യൂട്ട് ചെയ്യുക', en: 'Toggle mute' },
  { keys: 'L', ml: 'വരികൾ തുറക്കുക', en: 'Open lyrics' },
  { keys: 'E', ml: 'ഓഡിയോ സ്റ്റുഡിയോ EQ', en: 'Audio Studio EQ' },
  { keys: 'T', ml: 'സ്വലാത്ത് തസ്ബീഹ്', en: 'Salawat Tasbeeh' },
  { keys: 'Q', ml: 'അടുത്ത ഗാനങ്ങൾ (ക്യൂ)', en: 'Up Next queue' },
  { keys: 'F', ml: 'മജ്‌ലിസ് / കാർ മോഡ്', en: 'Majlis / Car mode' },
];

export const AudioStudioModal: React.FC<AudioStudioModalProps> = ({
  isOpen,
  onClose,
  isEnglish,
  eqEnabled,
  eqGains,
  activePresetId,
  hallAmbience,
  crossfadeEnabled,
  onToggleEq,
  onChangeBand,
  onSelectPreset,
  onToggleHallAmbience,
  onToggleCrossfade,
  onResetEq,
}) => {
  const [tab, setTab] = useState<'eq' | 'shortcuts'>('eq');

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isEnglish ? 'Audio Studio Console' : 'ഓഡിയോ സ്റ്റുഡിയോ കൺസോൾ'}
    >
      <div
        className="w-full max-w-xl rounded-3xl border shadow-2xl overflow-hidden animate-modal-enter"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 py-5 border-b flex items-center justify-between gap-4"
          style={{ borderColor: 'var(--border-muted)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-primary)',
              }}
            >
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold leading-tight">
                {isEnglish ? 'Acoustic Studio' : 'അക്കൗസ്റ്റിക് സ്റ്റുഡിയോ'}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isEnglish
                  ? '5-band equalizer, hall ambience & keyboard control'
                  : '5-ബാൻഡ് ഇക്വലൈസറും ഹാൾ സൗണ്ട് സ്റ്റേജും'}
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

        {/* Segmented Tabs */}
        <div className="px-6 pt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('eq')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer"
            style={{
              backgroundColor: tab === 'eq' ? 'var(--accent-primary)' : 'transparent',
              borderColor: tab === 'eq' ? 'var(--accent-primary)' : 'var(--border-muted)',
              color: tab === 'eq' ? 'var(--accent-ink)' : 'var(--text-secondary)',
            }}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{isEnglish ? 'Sound & EQ' : 'സൗണ്ട് & EQ'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('shortcuts')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer"
            style={{
              backgroundColor: tab === 'shortcuts' ? 'var(--accent-primary)' : 'transparent',
              borderColor: tab === 'shortcuts' ? 'var(--accent-primary)' : 'var(--border-muted)',
              color: tab === 'shortcuts' ? 'var(--accent-ink)' : 'var(--text-secondary)',
            }}
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>{isEnglish ? 'Shortcuts' : 'ഷോർട്ട്കട്ടുകൾ'}</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6">
          {tab === 'eq' ? (
            <>
              {/* Master EQ Enable Toggle + Reset */}
              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={eqEnabled}
                    onClick={() => onToggleEq(!eqEnabled)}
                    className="relative w-11 h-6 rounded-full transition-colors cursor-pointer"
                    style={{
                      backgroundColor: eqEnabled ? 'var(--accent-primary)' : 'var(--border-muted)',
                    }}
                  >
                    <span
                      className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        eqEnabled ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  </button>
                  <span className="text-sm font-medium">
                    {isEnglish ? 'Master Equalizer' : 'മാസ്റ്റർ ഇക്വലൈസർ'}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={onResetEq}
                  className="inline-flex items-center gap-1.5 text-xs font-medium hover:opacity-80 transition-opacity cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isEnglish ? 'Reset' : 'റീസെറ്റ്'}</span>
                </button>
              </div>

              {/* Acoustic Presets */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {EQ_PRESETS.map((preset) => {
                  const active = activePresetId === preset.id && eqEnabled;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      className="text-left p-3 rounded-2xl border transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                      style={{
                        borderColor: active ? 'var(--accent-primary)' : 'var(--border-muted)',
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      }}
                    >
                      <p
                        className="text-xs font-semibold truncate"
                        style={{ color: active ? 'var(--accent-primary)' : 'var(--text-primary)' }}
                      >
                        {isEnglish ? preset.nameEn : preset.nameMl}
                      </p>
                      <p className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                        {isEnglish ? preset.descriptionEn : preset.descriptionMl}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* 5-Band Parametric Sliders */}
              <div
                className="rounded-2xl border p-5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-muted)',
                }}
              >
                <div className="grid grid-cols-5 gap-3 sm:gap-5">
                  {EQ_LABELS.map((label, idx) => {
                    const gain = eqGains[idx];
                    const fillPercent = ((gain + 8) / 16) * 100;
                    return (
                      <div key={label} className="flex flex-col items-center gap-3">
                        <span
                          className="font-mono-num text-[11px] font-medium"
                          style={{
                            color: gain !== 0 && eqEnabled ? 'var(--accent-primary)' : 'var(--text-muted)',
                          }}
                        >
                          {gain > 0 ? `+${gain}` : gain}
                        </span>

                        <div className="relative h-32 w-8 flex items-center justify-center">
                          <div
                            className="w-1 h-full rounded-full relative overflow-hidden"
                            style={{ backgroundColor: 'var(--border-muted)' }}
                          >
                            <div
                              className="absolute bottom-0 inset-x-0 rounded-full transition-all duration-150"
                              style={{
                                height: `${fillPercent}%`,
                                backgroundColor: eqEnabled ? 'var(--accent-primary)' : 'var(--text-muted)',
                                opacity: eqEnabled ? 1 : 0.45,
                              }}
                            />
                          </div>
                          <input
                            type="range"
                            min={-8}
                            max={8}
                            step={0.5}
                            value={gain}
                            onChange={(e) => onChangeBand(idx, parseFloat(e.target.value))}
                            aria-label={`${label} Hz`}
                            className="studio-range absolute w-32 h-8 -rotate-90 cursor-pointer opacity-0"
                          />
                        </div>

                        <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          {label}Hz
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Acoustic Ambience & Crossfade Switches */}
              <div className="space-y-3">
                <div
                  className="flex items-center justify-between gap-4 p-4 rounded-2xl border"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-muted)',
                  }}
                >
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                    <div>
                      <p className="text-sm font-medium">
                        {isEnglish ? 'Sacred Hall Ambience' : 'മസ്ജിദ് ഹാൾ റീവേർബ്'}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {isEnglish
                          ? 'Subtle acoustic spaciousness tailored for devotional vocals'
                          : 'വരികൾക്ക് ശാന്തമായ മസ്ജിദ് അന്തരീക്ഷം നൽകുന്നു'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={hallAmbience}
                    onClick={() => onToggleHallAmbience(!hallAmbience)}
                    className="relative w-11 h-6 rounded-full shrink-0 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: hallAmbience ? 'var(--accent-primary)' : 'var(--border-muted)',
                    }}
                  >
                    <span
                      className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        hallAmbience ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                <div
                  className="flex items-center justify-between gap-4 p-4 rounded-2xl border"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-muted)',
                  }}
                >
                  <div>
                    <p className="text-sm font-medium">
                      {isEnglish ? 'Smooth Track Fade-In' : 'സ്മൂത്ത് ട്രാക്ക് ഫെയ്ഡ്-ഇൻ'}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {isEnglish
                        ? 'Gentle transition between back-to-back broadcasts'
                        : 'ഗാനങ്ങൾ മാറുമ്പോൾ മൃദുവായ ശബ്ദ തുടക്കം'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={crossfadeEnabled}
                    onClick={() => onToggleCrossfade(!crossfadeEnabled)}
                    className="relative w-11 h-6 rounded-full shrink-0 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: crossfadeEnabled ? 'var(--accent-primary)' : 'var(--border-muted)',
                    }}
                  >
                    <span
                      className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        crossfadeEnabled ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-muted)' }}>
              {SHORTCUTS.map((item) => (
                <div
                  key={item.keys}
                  className="py-3 flex items-center justify-between gap-4 text-sm"
                  style={{ borderColor: 'var(--border-muted)' }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {isEnglish ? item.en : item.ml}
                  </span>
                  <kbd
                    className="font-mono-num text-xs px-2.5 py-1 rounded-lg border shrink-0"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    {item.keys}
                  </kbd>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
