import type { TimestampLike } from '../types.ts';

export function formatRupiah(amount: number): string {
  if (!Number.isFinite(amount)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function toDateSafe(value?: TimestampLike | Date | string | null): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (typeof value.toDate === 'function') return value.toDate();
  return null;
}

export function formatDateTime(value?: TimestampLike | Date | string | null): string {
  const date = toDateSafe(value);
  if (!date) return 'Baru saja';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeOnly(value?: TimestampLike | Date | string | null): string {
  const date = toDateSafe(value);
  if (!date) return '--:--';
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateShort(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
  }).format(date);
}

export function formatElapsed(value?: TimestampLike | Date | string | null): string {
  const date = toDateSafe(value);
  if (!date) return 'Baru masuk';
  const diffMin = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (diffMin < 1) return 'Baru masuk';
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const hrs = Math.floor(diffMin / 60);
  const rem = diffMin % 60;
  return rem > 0 ? `${hrs} jam ${rem} mnt lalu` : `${hrs} jam lalu`;
}

/**
 * Deterministic URL-safe slug generated from an email address.
 */
export function emailToSlug(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/@/g, '_at_')
    .replace(/\./g, '_dot_')
    .replace(/[^a-z0-9_]/g, '_')
    .slice(0, 128);
}

export function generateSafeId(prefix: string, length = 14): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += chars[bytes[i] % chars.length];
  }
  return `${prefix}_${out}`;
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const bytes = new Uint8Array(2);
  crypto.getRandomValues(bytes);
  const num = String(((bytes[0] << 8) | bytes[1]) % 9000 + 1000);
  return `KWM-${y}${m}${d}-${num}`;
}

export function generateTransactionNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const bytes = new Uint8Array(2);
  crypto.getRandomValues(bytes);
  const num = String(((bytes[0] << 8) | bytes[1]) % 9000 + 1000);
  return `TRX-${y}${m}${d}-${num}`;
}

export function normalizeTableCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const digits = cleaned.replace(/^MEJA/, '');
  if (/^\d+$/.test(digits)) {
    return digits.padStart(2, '0');
  }
  return digits.slice(0, 12);
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeProductionBaseUrl(configured: string): {
  baseUrl: string;
  isPreviewOrLocal: boolean;
} {
  const candidate = configured.trim().replace(/\/+$/, '');
  const fallback =
    typeof window !== 'undefined' ? window.location.origin.replace(/\/+$/, '') : '';
  const active = isSafeExternalUrl(candidate) ? candidate : fallback;
  const lower = active.toLowerCase();
  const isPreviewOrLocal =
    !active ||
    lower.includes('localhost') ||
    lower.includes('127.0.0.1') ||
    lower.includes('ais-dev-') ||
    lower.includes('ais-pre-');
  return { baseUrl: active, isPreviewOrLocal };
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number): string => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join(
    '\r\n',
  );
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function playOrderChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5 gentle warm chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.36);
    });
    window.setTimeout(() => {
      void ctx.close();
    }, 900);
  } catch {
    // Ignore audio context errors when browser blocks autoplay prior to gesture.
  }
}

export function formatPhoneForWhatsApp(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return null;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return digits;
}

export function formatPhoneForTel(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return null;
  if (digits.startsWith('0')) return `+62${digits.slice(1)}`;
  return `+${digits}`;
}

export interface OperatingDaySchedule {
  dayIndex: number; // 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
  dayName: string;
  hoursText: string;
  isClosed: boolean;
  openMinutes: number | null;
  closeMinutes: number | null;
}

export interface OperatingStatusWib {
  isConfigured: boolean;
  isOpen: boolean;
  label: 'Buka Sekarang' | 'Tutup Sekarang';
  todayDayIndex: number;
  todayName: string;
  todayHours: string;
  currentTimeWib: string;
  schedule: OperatingDaySchedule[] | null;
}

const INDONESIAN_DAYS: { dayIndex: number; name: string; aliases: string[] }[] = [
  { dayIndex: 1, name: 'Senin', aliases: ['senin', 'sen', 'mon', 'monday'] },
  { dayIndex: 2, name: 'Selasa', aliases: ['selasa', 'sel', 'tue', 'tuesday'] },
  { dayIndex: 3, name: 'Rabu', aliases: ['rabu', 'rab', 'wed', 'wednesday'] },
  { dayIndex: 4, name: 'Kamis', aliases: ['kamis', 'kam', 'thu', 'thursday'] },
  { dayIndex: 5, name: 'Jumat', aliases: ['jumat', "jum'at", 'jum', 'fri', 'friday'] },
  { dayIndex: 6, name: 'Sabtu', aliases: ['sabtu', 'sab', 'sat', 'saturday'] },
  { dayIndex: 0, name: 'Minggu', aliases: ['minggu', 'ahad', 'min', 'sun', 'sunday'] },
];

const WEEKDAY_SHORT_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function findDayOrderIndex(token: string): number {
  const cleaned = token
    .trim()
    .toLowerCase()
    .replace(/^(?:hari|buka)\s+/i, '')
    .replace(/[.,]/g, '');
  return INDONESIAN_DAYS.findIndex((d) => d.aliases.includes(cleaned));
}

function expandDayLabel(label: string): number[] {
  const lower = label.trim().toLowerCase();
  if (!lower) return [];
  if (/(setiap\s+hari|tiap\s+hari|every\s*day|daily|all\s+days)/.test(lower)) {
    return INDONESIAN_DAYS.map((d) => d.dayIndex);
  }
  if (/(hari\s+kerja|weekdays?)/.test(lower)) {
    return [1, 2, 3, 4, 5];
  }
  if (/(akhir\s+pekan|weekends?)/.test(lower)) {
    return [6, 0];
  }

  const out: number[] = [];
  const parts = lower.split(/(?:,|&|\bdan\b)/i);
  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;
    const rangeMatch = part.match(/^(.+?)\s*(?:[-–—]|s\/?d|sampai(?:\s+dengan)?|hingga|to)\s*(.+)$/i);
    if (rangeMatch) {
      const startPos = findDayOrderIndex(rangeMatch[1]);
      const endPos = findDayOrderIndex(rangeMatch[2]);
      if (startPos !== -1 && endPos !== -1) {
        let pos = startPos;
        for (let guard = 0; guard < 7; guard += 1) {
          out.push(INDONESIAN_DAYS[pos].dayIndex);
          if (pos === endPos) break;
          pos = (pos + 1) % 7;
        }
        continue;
      }
    }
    const singlePos = findDayOrderIndex(part);
    if (singlePos !== -1) {
      out.push(INDONESIAN_DAYS[singlePos].dayIndex);
    }
  }
  return Array.from(new Set(out));
}

function parseTimeRange(
  text: string,
): { openMinutes: number; closeMinutes: number; formatted: string } | null {
  if (/\b24\s*jam\b/i.test(text)) {
    return { openMinutes: 0, closeMinutes: 24 * 60, formatted: 'Buka 24 Jam (WIB)' };
  }
  const match = text.match(
    /(\d{1,2})[.:](\d{2})\s*(?:[-–—]|s\/?d|sampai(?:\s+dengan)?|hingga|to)\s*(\d{1,2})[.:](\d{2})(?:\s*(WIB|WITA|WIT))?/i,
  );
  if (!match) return null;
  const oh = Number(match[1]);
  const om = Number(match[2]);
  const ch = Number(match[3]);
  const cm = Number(match[4]);
  const tz = (match[5] || 'WIB').toUpperCase();
  if (oh < 0 || oh > 23 || om < 0 || om > 59) return null;
  if (ch < 0 || ch > 24 || cm < 0 || cm > 59 || (ch === 24 && cm > 0)) return null;
  const openMinutes = oh * 60 + om;
  const closeMinutes = ch * 60 + cm;
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    openMinutes,
    closeMinutes,
    formatted: `${pad(oh)}.${pad(om)}–${pad(ch)}.${pad(cm)} ${tz}`,
  };
}

function isClosedLabel(text: string): boolean {
  return /\b(tutup|libur|closed|off)\b/i.test(text);
}

/**
 * Parses database-stored operating hours into a 7-day Senin–Minggu schedule.
 * Supports multi-line entries (e.g. "Senin: 09.00–18.30 WIB"), day ranges
 * ("Senin - Jumat: 09.00-18.30"), single-line ("Setiap hari, 09.00–18.30 WIB"),
 * and closed days ("Minggu: Tutup"). Returns null for unparseable freeform text.
 */
export function parseOperatingHours(raw: string): OperatingDaySchedule[] | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const entryMap = new Map<
    number,
    { hoursText: string; isClosed: boolean; openMinutes: number | null; closeMinutes: number | null }
  >();

  const lines = trimmed
    .split(/[\r\n;]+/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    let dayPart = '';
    let valuePart = line;

    const colonMatch = line.match(/^([^:\d][^:]*?)\s*:\s*(.+)$/);
    if (colonMatch) {
      dayPart = colonMatch[1].trim();
      valuePart = colonMatch[2].trim();
    } else {
      const timePos = line.search(/(\d{1,2}[.:]\d{2}|24\s*jam|\b(?:tutup|libur|closed|off)\b)/i);
      if (timePos > 0) {
        dayPart = line.slice(0, timePos).replace(/[,:\s]+$/, '').trim();
        valuePart = line.slice(timePos).trim();
      }
    }

    const range = parseTimeRange(valuePart);
    const closed = !range && isClosedLabel(valuePart);
    if (!range && !closed) continue;

    let targets = dayPart ? expandDayLabel(dayPart) : [];
    if (targets.length === 0 && !dayPart) {
      targets = INDONESIAN_DAYS.map((d) => d.dayIndex);
    }
    if (targets.length === 0) continue;

    const entry = range
      ? {
          hoursText: range.formatted,
          isClosed: false,
          openMinutes: range.openMinutes,
          closeMinutes: range.closeMinutes,
        }
      : {
          hoursText: 'Tutup',
          isClosed: true,
          openMinutes: null,
          closeMinutes: null,
        };

    for (const idx of targets) {
      entryMap.set(idx, entry);
    }
  }

  if (entryMap.size === 0) return null;

  return INDONESIAN_DAYS.map((day) => {
    const found = entryMap.get(day.dayIndex);
    if (!found) {
      return {
        dayIndex: day.dayIndex,
        dayName: day.name,
        hoursText: 'Tutup',
        isClosed: true,
        openMinutes: null,
        closeMinutes: null,
      };
    }
    return {
      dayIndex: day.dayIndex,
      dayName: day.name,
      ...found,
    };
  });
}

export function getOperatingStatusWib(raw: string, now: Date = new Date()): OperatingStatusWib {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  const weekdayPart = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value || '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || '0');
  const todayDayIndex = WEEKDAY_SHORT_MAP[weekdayPart] ?? 1;
  const todayMeta = INDONESIAN_DAYS.find((d) => d.dayIndex === todayDayIndex) || INDONESIAN_DAYS[0];
  const nowMinutes = hour * 60 + minute;
  const currentTimeWib = `${String(hour).padStart(2, '0')}.${String(minute).padStart(2, '0')} WIB`;

  const schedule = parseOperatingHours(raw);
  if (!schedule) {
    return {
      isConfigured: false,
      isOpen: false,
      label: 'Tutup Sekarang',
      todayDayIndex,
      todayName: todayMeta.name,
      todayHours: raw.trim(),
      currentTimeWib,
      schedule: null,
    };
  }

  const today = schedule.find((d) => d.dayIndex === todayDayIndex);
  let isOpen = false;
  if (today && !today.isClosed && today.openMinutes !== null && today.closeMinutes !== null) {
    if (today.closeMinutes > today.openMinutes) {
      isOpen = nowMinutes >= today.openMinutes && nowMinutes < today.closeMinutes;
    } else if (today.closeMinutes === today.openMinutes) {
      isOpen = true;
    } else {
      isOpen = nowMinutes >= today.openMinutes || nowMinutes < today.closeMinutes;
    }
  }

  return {
    isConfigured: true,
    isOpen,
    label: isOpen ? 'Buka Sekarang' : 'Tutup Sekarang',
    todayDayIndex,
    todayName: todayMeta.name,
    todayHours: today ? today.hoursText : 'Tutup',
    currentTimeWib,
    schedule,
  };
}
