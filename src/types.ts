export type ActiveView =
  | 'overview'
  | 'hierarchy'
  | 'projects'
  | 'videos'
  | 'meetings';

export type OrgRole =
  | 'a1_genel_koordinator'
  | 'a2_proje_sorumlusu'
  | 'a3_islem_personeli'
  | 'b_birim_koordinatoru'
  | 'b_alt_proje_sorumlusu'
  | 'b_islem_personeli';

export type ProjectType = 'proje' | 'gelistirme' | 'iyilestirme';

export type ProjectStatus =
  | 'devam_ediyor'
  | 'sunuldu'
  | 'tamamlandi'
  | 'gecikmede';

export type UnitColorKey = 'indigo' | 'teal' | 'amber' | 'violet' | 'rose' | 'sky';

export interface Person {
  id: string;
  code: string; // A1, A2, A3, B1-1...
  fullName: string;
  title: string;
  role: OrgRole;
  unitId: string | null; // null = A Birimi
  reportsToId: string | null;
  email: string;
  phone: string;
}

export interface Unit {
  id: string;
  name: string; // e.g., "B1 Birimi" (user can rename to real org name)
  code: string; // B1, B2, B3, B4
  subUnitName: string; // e.g., "B1 Alt Proje Yönetim Birimi"
  colorKey: UnitColorKey;
  note: string;
  coordinatorId: string | null;
  weeklyMeetingDay: string;
}

export interface Milestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface ProgressUpdate {
  id: string;
  date: string;
  authorId: string;
  summary: string;
  resultingPercent: number;
}

export interface Project {
  id: string;
  code: string;
  title: string;
  description: string;
  type: ProjectType;
  status: ProjectStatus;
  unitId: string;
  managerId: string;
  targetDate: string;
  progress: number;
  milestones: Milestone[];
  updates: ProgressUpdate[];
}

export type VideoSourceType = 'local' | 'url' | 'showcase';

export interface PromoVideo {
  id: string;
  title: string;
  description: string;
  projectId: string | null;
  unitId: string;
  recordedDate: string;
  durationLabel: string;
  sourceType: VideoSourceType;
  externalUrl?: string;
  localFileKey?: string;
  fileName?: string;
  fileSizeBytes?: number;
  thumbnailUrl: string;
}

export type MeetingCadence = 'aylik' | 'haftalik';

export type AttendanceStatus =
  | 'katildi'
  | 'cevrimici'
  | 'mazeretli'
  | 'katilmadi';

export interface AttendanceEntry {
  personId: string;
  status: AttendanceStatus;
}

export type ActionItemStatus = 'acik' | 'tamamlandi';

export interface ActionItem {
  id: string;
  title: string;
  ownerId: string;
  dueDate: string;
  status: ActionItemStatus;
}

export type MeetingApprovalStatus = 'taslak' | 'onaylandi';

export interface Meeting {
  id: string;
  code: string;
  title: string;
  cadence: MeetingCadence;
  unitId: string | null; // null = A Birimi genel toplantısı
  date: string;
  startTime: string;
  location: string;
  chairId: string;
  recorderId: string;
  approvalStatus: MeetingApprovalStatus;
  agenda: string;
  outcomeSummary: string;
  attendance: AttendanceEntry[];
  actionItems: ActionItem[];
}

export interface AppData {
  topUnitName: string;
  units: Unit[]; // Independent B organizations reporting to A Birimi
  people: Person[];
  projects: Project[];
  videos: PromoVideo[];
  meetings: Meeting[];
}
