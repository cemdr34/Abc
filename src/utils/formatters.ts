import type {
  ActionItemStatus,
  AttendanceStatus,
  MeetingApprovalStatus,
  MeetingCadence,
  OrgRole,
  ProjectStatus,
  ProjectType,
  UnitColorKey,
} from '../types';

export const ROLE_LABELS: Record<OrgRole, string> = {
  a1_genel_koordinator: 'Genel Koordinatör',
  a2_proje_sorumlusu: 'Proje Sorumlusu',
  a3_islem_personeli: 'Proje İşlem Personeli',
  b_birim_koordinatoru: 'Birim Koordinatörü',
  b_alt_proje_sorumlusu: 'Alt Proje Sorumlusu',
  b_islem_personeli: 'İşlem Personeli',
};

export const UNIT_COLOR_THEMES: Record<
  UnitColorKey,
  {
    name: string;
    bar: string;
    topBorder: string;
    softBg: string;
    text: string;
    badgeBg: string;
    avatarBg: string;
  }
> = {
  indigo: {
    name: 'İndigo',
    bar: 'bg-indigo-600',
    topBorder: 'border-t-indigo-600',
    softBg: 'bg-indigo-50/70',
    text: 'text-indigo-700',
    badgeBg: 'bg-indigo-600 text-white',
    avatarBg: 'bg-indigo-100 text-indigo-800',
  },
  teal: {
    name: 'Turkuaz',
    bar: 'bg-teal-600',
    topBorder: 'border-t-teal-600',
    softBg: 'bg-teal-50/70',
    text: 'text-teal-700',
    badgeBg: 'bg-teal-600 text-white',
    avatarBg: 'bg-teal-100 text-teal-800',
  },
  amber: {
    name: 'Kehribar',
    bar: 'bg-amber-500',
    topBorder: 'border-t-amber-500',
    softBg: 'bg-amber-50/70',
    text: 'text-amber-700',
    badgeBg: 'bg-amber-500 text-white',
    avatarBg: 'bg-amber-100 text-amber-800',
  },
  violet: {
    name: 'Mor',
    bar: 'bg-violet-600',
    topBorder: 'border-t-violet-600',
    softBg: 'bg-violet-50/70',
    text: 'text-violet-700',
    badgeBg: 'bg-violet-600 text-white',
    avatarBg: 'bg-violet-100 text-violet-800',
  },
  rose: {
    name: 'Gül',
    bar: 'bg-rose-600',
    topBorder: 'border-t-rose-600',
    softBg: 'bg-rose-50/70',
    text: 'text-rose-700',
    badgeBg: 'bg-rose-600 text-white',
    avatarBg: 'bg-rose-100 text-rose-800',
  },
  sky: {
    name: 'Gök Mavisi',
    bar: 'bg-sky-600',
    topBorder: 'border-t-sky-600',
    softBg: 'bg-sky-50/70',
    text: 'text-sky-700',
    badgeBg: 'bg-sky-600 text-white',
    avatarBg: 'bg-sky-100 text-sky-800',
  },
};

export function isTopUnitRole(role: OrgRole): boolean {
  return (
    role === 'a1_genel_koordinator' ||
    role === 'a2_proje_sorumlusu' ||
    role === 'a3_islem_personeli'
  );
}

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  proje: 'Proje',
  gelistirme: 'Geliştirme',
  iyilestirme: 'İyileştirme',
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  devam_ediyor: 'Devam Ediyor',
  sunuldu: 'A Birimine Sunuldu',
  tamamlandi: 'Tamamlandı',
  gecikmede: 'Gecikmede',
};

export const PROJECT_STATUS_TEXT_COLOR: Record<ProjectStatus, string> = {
  devam_ediyor: 'text-indigo-700',
  sunuldu: 'text-amber-700',
  tamamlandi: 'text-emerald-700',
  gecikmede: 'text-rose-700',
};

export const MEETING_CADENCE_LABELS: Record<MeetingCadence, string> = {
  haftalik: 'Haftalık (B Birimi)',
  aylik: 'Aylık (A Birimi)',
};

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  katildi: 'Katıldı',
  cevrimici: 'Çevrimiçi',
  mazeretli: 'Mazeretli',
  katilmadi: 'Katılmadı',
};

export const ATTENDANCE_STATUS_COLORS: Record<AttendanceStatus, string> = {
  katildi: 'text-emerald-700',
  cevrimici: 'text-indigo-700',
  mazeretli: 'text-amber-700',
  katilmadi: 'text-rose-700',
};

export const ACTION_STATUS_LABELS: Record<ActionItemStatus, string> = {
  acik: 'Açık',
  tamamlandi: 'Tamamlandı',
};

export const APPROVAL_STATUS_LABELS: Record<MeetingApprovalStatus, string> = {
  taslak: 'Taslak',
  onaylandi: 'Onaylandı',
};

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

export function formatDateTR(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

export function daysSinceISO(isoDate: string): number {
  if (!isoDate) return 999;
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return 999;
  const today = new Date();
  const now = today.getFullYear() >= 2026 ? today : new Date(2026, 11, 29);
  now.setHours(0, 0, 0, 0);
  return Math.max(
    0,
    Math.round((now.getTime() - new Date(y, m - 1, d).getTime()) / 86400000)
  );
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isOverdue(
  isoDate: string,
  status: ProjectStatus | ActionItemStatus
): boolean {
  if (status === 'tamamlandi' || !isoDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return false;
  return new Date(y, m - 1, d) < today;
}

export function parseEmbedVideoUrl(
  url: string
): { kind: 'iframe' | 'video'; src: string } | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace('www.', '').toLowerCase();
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = parsed.searchParams.get('v');
      if (id) return { kind: 'iframe', src: `https://www.youtube.com/embed/${id}` };
      if (parsed.pathname.startsWith('/embed/')) return { kind: 'iframe', src: trimmed };
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1);
      if (id) return { kind: 'iframe', src: `https://www.youtube.com/embed/${id}` };
    }
    if (host === 'vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return { kind: 'iframe', src: `https://player.vimeo.com/video/${id}` };
      }
    }
    return { kind: 'video', src: trimmed };
  } catch {
    return null;
  }
}

export function todayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function formatDurationSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
  const total = Math.round(seconds);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(
    total % 60
  ).padStart(2, '0')}`;
}
