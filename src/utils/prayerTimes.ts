export interface PrayerLocation {
  id: string;
  nameMl: string;
  nameEn: string;
  country: string;
  lat: number;
  lng: number;
  tzOffsetHours: number; // e.g., 5.5 for IST, 4 for UAE, 3 for KSA/Qatar
}

export const PRESET_LOCATIONS: PrayerLocation[] = [
  { id: 'malappuram', nameMl: 'മലപ്പുറം', nameEn: 'Malappuram', country: 'IN', lat: 11.0510, lng: 76.0711, tzOffsetHours: 5.5 },
  { id: 'kozhikode', nameMl: 'കോഴിക്കോട്', nameEn: 'Kozhikode', country: 'IN', lat: 11.2588, lng: 75.7804, tzOffsetHours: 5.5 },
  { id: 'kochi', nameMl: 'കൊച്ചി', nameEn: 'Kochi', country: 'IN', lat: 9.9312, lng: 76.2673, tzOffsetHours: 5.5 },
  { id: 'kannur', nameMl: 'കണ്ണൂർ', nameEn: 'Kannur', country: 'IN', lat: 11.8745, lng: 75.3704, tzOffsetHours: 5.5 },
  { id: 'thrissur', nameMl: 'തൃശ്ശൂർ', nameEn: 'Thrissur', country: 'IN', lat: 10.5276, lng: 76.2144, tzOffsetHours: 5.5 },
  { id: 'kasaragod', nameMl: 'കാസർകോട്', nameEn: 'Kasaragod', country: 'IN', lat: 12.4996, lng: 74.9869, tzOffsetHours: 5.5 },
  { id: 'trivandrum', nameMl: 'തിരുവനന്തപുരം', nameEn: 'Thiruvananthapuram', country: 'IN', lat: 8.5241, lng: 76.9366, tzOffsetHours: 5.5 },
  { id: 'dubai', nameMl: 'ദുബായ്', nameEn: 'Dubai', country: 'AE', lat: 25.2048, lng: 55.2708, tzOffsetHours: 4.0 },
  { id: 'doha', nameMl: 'ദോഹ', nameEn: 'Doha', country: 'QA', lat: 25.2854, lng: 51.5310, tzOffsetHours: 3.0 },
  { id: 'riyadh', nameMl: 'റിയാദ്', nameEn: 'Riyadh', country: 'SA', lat: 24.7136, lng: 46.6753, tzOffsetHours: 3.0 },
  { id: 'jeddah', nameMl: 'ജിദ്ദ', nameEn: 'Jeddah', country: 'SA', lat: 21.4858, lng: 39.1925, tzOffsetHours: 3.0 },
  { id: 'madinah', nameMl: 'മദീന മുനവ്വറ', nameEn: 'Madinah', country: 'SA', lat: 24.4672, lng: 39.6112, tzOffsetHours: 3.0 },
];

export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface DailyPrayerTimes {
  fajr: number;    // minutes from midnight (local)
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function fixAngle(a: number): number {
  let res = a % 360;
  if (res < 0) res += 360;
  return res;
}

function fixHour(h: number): number {
  let res = h % 24;
  if (res < 0) res += 24;
  return res;
}

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    B -
    1524.5
  );
}

function sunPosition(jd: number): { declination: number; eqTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(g * DEG_TO_RAD) + 0.02 * Math.sin(2 * g * DEG_TO_RAD));
  const e = 23.439 - 0.00000036 * D;

  const RA =
    Math.atan2(
      Math.cos(e * DEG_TO_RAD) * Math.sin(L * DEG_TO_RAD),
      Math.cos(L * DEG_TO_RAD)
    ) * RAD_TO_DEG;

  const eqTime = q / 15 - fixHour(RA / 15);
  const declination = Math.asin(Math.sin(e * DEG_TO_RAD) * Math.sin(L * DEG_TO_RAD)) * RAD_TO_DEG;

  return { declination, eqTime };
}

function computeHourAngle(lat: number, decl: number, angle: number): number {
  const cosH =
    (-Math.sin(angle * DEG_TO_RAD) - Math.sin(lat * DEG_TO_RAD) * Math.sin(decl * DEG_TO_RAD)) /
    (Math.cos(lat * DEG_TO_RAD) * Math.cos(decl * DEG_TO_RAD));
  const clamped = Math.max(-1, Math.min(1, cosH));
  return Math.acos(clamped) * RAD_TO_DEG / 15;
}

/**
 * Calculates accurate solar prayer times using the MWL/Kerala-standard angles (18° Fajr, 17° Isha, Shafi Asr factor=1).
 */
export function calculatePrayerTimes(date: Date, loc: PrayerLocation): DailyPrayerTimes {
  const jd = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) - loc.lng / (15 * 24);
  const { declination, eqTime } = sunPosition(jd + 0.5);

  const noon = fixHour(12 + loc.tzOffsetHours - loc.lng / 15 - eqTime);

  const fajrHA = computeHourAngle(loc.lat, declination, 18);
  const sunriseHA = computeHourAngle(loc.lat, declination, 0.833);
  const maghribHA = sunriseHA;
  const ishaHA = computeHourAngle(loc.lat, declination, 17);

  // Shafi'i Asr (shadow factor = 1)
  const asrAngle =
    -Math.atan(1 / (1 + Math.tan(Math.abs(loc.lat - declination) * DEG_TO_RAD))) * RAD_TO_DEG;
  const asrHA = computeHourAngle(loc.lat, declination, asrAngle);

  const toMins = (hours: number) => Math.round(fixHour(hours) * 60);

  return {
    fajr: toMins(noon - fajrHA),
    sunrise: toMins(noon - sunriseHA),
    dhuhr: toMins(noon + 1 / 60),
    asr: toMins(noon + asrHA),
    maghrib: toMins(noon + maghribHA + 1 / 60),
    isha: toMins(noon + ishaHA),
  };
}

/**
 * Returns bearing in degrees clockwise from True North toward Ka'bah (21.4225°N, 39.8262°E).
 */
export function calculateQiblaBearing(lat: number, lng: number): number {
  const kaabaLat = 21.422487 * DEG_TO_RAD;
  const kaabaLng = 39.826206 * DEG_TO_RAD;
  const userLat = lat * DEG_TO_RAD;
  const userLng = lng * DEG_TO_RAD;

  const dLng = kaabaLng - userLng;
  const y = Math.sin(dLng);
  const x = Math.cos(userLat) * Math.tan(kaabaLat) - Math.sin(userLat) * Math.cos(dLng);
  const brng = Math.atan2(y, x) * RAD_TO_DEG;
  return fixAngle(brng);
}

export function formatMinutesTo12h(totalMins: number): string {
  const wrapped = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${period}`;
}

export function getCompassLabel(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(fixAngle(deg) / 22.5) % 16;
  return dirs[idx];
}

export function getNextPrayer(
  times: DailyPrayerTimes,
  now: Date
): { key: Exclude<PrayerName, 'sunrise'>; remainingSec: number; isTomorrow: boolean } {
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const order: Array<Exclude<PrayerName, 'sunrise'>> = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  for (const key of order) {
    const targetSec = times[key] * 60;
    if (targetSec > nowSec) {
      return { key, remainingSec: targetSec - nowSec, isTomorrow: false };
    }
  }

  // Next is tomorrow's Fajr
  const remainingSec = 86400 - nowSec + times.fajr * 60;
  return { key: 'fajr', remainingSec, isTomorrow: true };
}
