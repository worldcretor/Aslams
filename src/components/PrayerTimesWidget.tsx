import React, { useEffect, useMemo, useState } from 'react';
import { Compass, MapPin, Navigation, ChevronDown } from 'lucide-react';
import {
  PRESET_LOCATIONS,
  PrayerLocation,
  calculatePrayerTimes,
  calculateQiblaBearing,
  formatMinutesTo12h,
  getCompassLabel,
  getNextPrayer,
} from '../utils/prayerTimes';

interface PrayerTimesWidgetProps {
  isEnglish: boolean;
}

const LOCATION_STORAGE_KEY = 'madh_prayer_location';

const PRAYER_LABELS: Record<
  'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha',
  { ml: string; en: string }
> = {
  fajr: { ml: 'സുബ്ഹ്', en: 'Fajr' },
  sunrise: { ml: 'സൂര്യോദയം', en: 'Sunrise' },
  dhuhr: { ml: 'ളുഹ്ർ', en: 'Dhuhr' },
  asr: { ml: 'അസ്ർ', en: 'Asr' },
  maghrib: { ml: 'മഗ്‌രിബ്', en: 'Maghrib' },
  isha: { ml: 'ഇശാ', en: 'Isha' },
};

function formatCountdown(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const PrayerTimesWidget: React.FC<PrayerTimesWidgetProps> = ({ isEnglish }) => {
  const [location, setLocation] = useState<PrayerLocation>(() => {
    try {
      const saved = localStorage.getItem(LOCATION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as PrayerLocation;
        if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
          return parsed;
        }
      }
    } catch {}
    return PRESET_LOCATIONS[0]; // Malappuram default
  });

  const [now, setNow] = useState<Date>(() => new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [showQibla, setShowQibla] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!showQibla || typeof window === 'undefined') return;
    const handleOrientation = (e: DeviceOrientationEvent) => {
      const webkitHeading = (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !isNaN(webkitHeading)) {
        setDeviceHeading(webkitHeading);
      } else if (typeof e.alpha === 'number' && !isNaN(e.alpha)) {
        setDeviceHeading((360 - e.alpha) % 360);
      }
    };
    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [showQibla]);

  const times = useMemo(() => calculatePrayerTimes(now, location), [
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    location,
  ]);

  const nextPrayer = useMemo(() => getNextPrayer(times, now), [times, now]);
  const qiblaDeg = useMemo(() => calculateQiblaBearing(location.lat, location.lng), [location.lat, location.lng]);
  const qiblaDirection = getCompassLabel(qiblaDeg);
  const needleRotation = deviceHeading !== null ? qiblaDeg - deviceHeading : qiblaDeg;

  const saveLocation = (loc: PrayerLocation) => {
    setLocation(loc);
    setShowPicker(false);
    setGeoNotice(null);
    try {
      localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(loc));
    } catch {}
  };

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoNotice(isEnglish ? 'Location not supported' : 'ലൊക്കേഷൻ ലഭ്യമല്ല');
      return;
    }
    setGeoLoading(true);
    setGeoNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tzOffsetHours = -new Date().getTimezoneOffset() / 60;
        const customLoc: PrayerLocation = {
          id: 'gps',
          nameMl: 'നിങ്ങളുടെ സ്ഥലം',
          nameEn: 'My Location',
          country: '',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          tzOffsetHours,
        };
        setGeoLoading(false);
        saveLocation(customLoc);
      },
      () => {
        setGeoLoading(false);
        setGeoNotice(isEnglish ? 'Location permission denied' : 'ലൊക്കേഷൻ അനുമതി ലഭിച്ചില്ല');
      },
      { timeout: 8000 }
    );
  };

  const prayerRows: Array<'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'> = [
    'fajr',
    'sunrise',
    'dhuhr',
    'asr',
    'maghrib',
    'isha',
  ];

  return (
    <div
      className="rounded-3xl border p-6 space-y-5"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-muted)',
      }}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-xs font-medium block" style={{ color: 'var(--text-muted)' }}>
            {isEnglish ? 'Prayer Times & Qibla' : 'നിസ്കാര സമയവും ഖിബ്‌ലയും'}
          </span>
          <button
            type="button"
            onClick={() => setShowPicker(!showPicker)}
            className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold transition-opacity hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--text-primary)' }}
          >
            <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
            <span>{isEnglish ? location.nameEn : location.nameMl}</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showPicker ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowQibla(!showQibla)}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-xs font-medium transition-colors hover:bg-[var(--bg-hover)] cursor-pointer whitespace-nowrap"
          style={{
            borderColor: showQibla ? 'var(--accent-primary)' : 'var(--border-muted)',
            backgroundColor: showQibla ? 'var(--accent-soft)' : 'transparent',
            color: showQibla ? 'var(--accent-primary)' : 'var(--text-secondary)',
          }}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>{isEnglish ? 'Qibla' : 'ഖിബ്‌ല'}</span>
        </button>
      </div>

      {/* Location Selector Drawer */}
      {showPicker && (
        <div
          className="rounded-2xl border p-3 space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={handleUseGps}
            disabled={geoLoading}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium border transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-primary)',
            }}
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>
              {geoLoading
                ? (isEnglish ? 'Detecting location…' : 'സ്ഥലം കണ്ടെത്തുന്നു…')
                : (isEnglish ? 'Use Current Location' : 'നിലവിലെ സ്ഥലം ഉപയോഗിക്കുക')}
            </span>
          </button>
          {geoNotice && (
            <p className="text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
              {geoNotice}
            </p>
          )}
          <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
            {PRESET_LOCATIONS.map((loc) => {
              const active = loc.id === location.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => saveLocation(loc)}
                  className="text-left px-2.5 py-2 rounded-xl text-xs transition-colors hover:bg-[var(--bg-hover)] cursor-pointer truncate"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {isEnglish ? loc.nameEn : loc.nameMl}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Next Prayer Countdown Showcase */}
      <div
        className="rounded-2xl border p-4 flex items-center justify-between gap-3"
        style={{
          backgroundColor: 'var(--accent-soft)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {isEnglish ? 'Next Prayer' : 'അടുത്ത നിസ്കാരം'}
          </p>
          <p className="font-display text-xl font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
            {isEnglish ? PRAYER_LABELS[nextPrayer.key].en : PRAYER_LABELS[nextPrayer.key].ml}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono-num text-lg font-semibold" style={{ color: 'var(--accent-primary)' }}>
            {formatCountdown(nextPrayer.remainingSec)}
          </p>
          <p className="font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {formatMinutesTo12h(times[nextPrayer.key])}
          </p>
        </div>
      </div>

      {/* Interactive Qibla Compass View OR Daily Timetable */}
      {showQibla ? (
        <div className="flex flex-col items-center py-3 space-y-3">
          <div
            className="relative w-40 h-40 rounded-full border flex items-center justify-center"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {/* Cardinal Labels */}
            <span className="absolute top-2.5 text-[10px] font-mono-num font-semibold" style={{ color: 'var(--accent-primary)' }}>N</span>
            <span className="absolute bottom-2.5 text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>S</span>
            <span className="absolute right-3 text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>E</span>
            <span className="absolute left-3 text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>W</span>

            {/* Rotating Bearing Needle */}
            <div
              className="w-full h-full flex items-center justify-center transition-transform duration-300 ease-out"
              style={{ transform: `rotate(${needleRotation}deg)` }}
            >
              <div className="relative h-24 w-2 flex flex-col items-center">
                <div
                  className="w-0 h-0 border-l-[7px] border-r-[7px] border-b-[16px] border-l-transparent border-r-transparent"
                  style={{ borderBottomColor: 'var(--accent-primary)' }}
                />
                <div
                  className="w-[2px] flex-1"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                />
                <div
                  className="w-2.5 h-2.5 rounded-full border-2"
                  style={{ borderColor: 'var(--accent-primary)', backgroundColor: 'var(--bg-surface)' }}
                />
                <div
                  className="w-[1.5px] h-7 opacity-35"
                  style={{ backgroundColor: 'var(--text-muted)' }}
                />
              </div>
            </div>
          </div>

          <div className="text-center space-y-0.5">
            <p className="font-mono-num text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {Math.round(qiblaDeg)}° {qiblaDirection}
            </p>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {deviceHeading !== null
                ? (isEnglish ? 'Live compass active' : 'തത്സമയ കോമ്പസ് സജീവമാണ്')
                : (isEnglish ? 'Bearing from True North to Makkah' : 'വടക്ക് നിന്ന് മക്കയിലേക്കുള്ള ദിശ')}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-1">
          {prayerRows.map((key) => {
            const isNext = key === nextPrayer.key;
            return (
              <div
                key={key}
                className="flex items-center justify-between py-1.5 border-b text-xs"
                style={{
                  borderColor: 'var(--border-muted)',
                  color: isNext ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
              >
                <span className={isNext ? 'font-semibold' : ''}>
                  {isEnglish ? PRAYER_LABELS[key].en : PRAYER_LABELS[key].ml}
                </span>
                <span className="font-mono-num text-[11px] font-medium">
                  {formatMinutesTo12h(times[key])}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
