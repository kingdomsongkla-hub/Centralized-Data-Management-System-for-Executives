export type ExecRole = '' | 'pending' | 'command' | 'operations' | 'directorate';
export type ActiveRole = 'command' | 'operations' | 'directorate';
export type ExecStatus = 'pending' | 'approved' | 'rejected';

export type ApplicantStatus =
  | 'รอตรวจสอบ'
  | 'กำลังดำเนินการ'
  | 'ผ่าน'
  | 'ผ่านการคัดเลือก'
  | 'ไม่ผ่าน'
  | 'ไม่ผ่านการคัดเลือก'
  | 'ยกเลิกการสมัคร'
  | '';

export const CLOSED_APPLICANT_STATUSES = [
  'ผ่าน',
  'ผ่านการคัดเลือก',
  'ไม่ผ่าน',
  'ไม่ผ่านการคัดเลือก',
  'ยกเลิกการสมัคร',
] as const;

export function isPendingApplicantStatus(rawStatus?: string | null): boolean {
  const s = (rawStatus ?? '').trim();
  if (s === '') return true;
  if ((CLOSED_APPLICANT_STATUSES as readonly string[]).includes(s)) return false;
  return s === 'รอตรวจสอบ' || s === 'กำลังดำเนินการ';
}

export function normalizeApplicantStatus(rawStatus?: string | null): ApplicantStatus {
  const s = (rawStatus ?? '').trim();
  if (s === 'กำลังดำเนินการ') return 'กำลังดำเนินการ';
  if (s === 'ผ่าน' || s === 'ผ่านการคัดเลือก') return 'ผ่าน';
  if (s === 'ไม่ผ่าน' || s === 'ไม่ผ่านการคัดเลือก') return 'ไม่ผ่าน';
  if (s.includes('ยกเลิก')) return 'ยกเลิกการสมัคร';
  return 'รอตรวจสอบ';
}

export type MemberStatus = 'สมาชิกประจำการ' | 'พักการปฏิบัติหน้าที่' | 'ปลดประจำการ';

export type HistoryAction =
  | 'อนุมัติผู้สมัคร'
  | 'ไม่อนุมัติ'
  | 'ปรับขั้น / เลื่อนยศ'
  | 'อัปเดตคะแนน'
  | 'แก้ไขข้อมูลสมาชิก'
  | 'ลบสมาชิก'
  | 'อนุมัติบัญชี Google'
  | 'ปฏิเสธบัญชี Google'
  | 'อัปเดตการตั้งค่า';

export type ScreenId =
  | 'home'
  | 'dashboard'
  | 'applicants'
  | 'members'
  | 'member-detail'
  | 'history'
  | 'official-report'
  | 'settings'
  | 'role-permissions'
  | 'profile'
  | 'access-matrix';

export type RolePermissionKey =
  | 'viewDashboard'
  | 'decideApplicants'
  | 'setInitialRank'
  | 'editMembersAndScore'
  | 'promoteMembers'
  | 'deleteMembers'
  | 'manageSystemSettings';

export type RolePermissionMap = Record<RolePermissionKey, boolean>;

export interface RolePermissionsConfig {
  command: RolePermissionMap;
  operations: RolePermissionMap;
  directorate: RolePermissionMap;
  updatedByUid?: string;
  updatedAt?: unknown;
}

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionsConfig = {
  command: {
    viewDashboard: true,
    decideApplicants: true,
    setInitialRank: true,
    editMembersAndScore: true,
    promoteMembers: true,
    deleteMembers: true,
    manageSystemSettings: true,
  },
  operations: {
    viewDashboard: true,
    decideApplicants: true,
    setInitialRank: false,
    editMembersAndScore: false,
    promoteMembers: false,
    deleteMembers: false,
    manageSystemSettings: false,
  },
  directorate: {
    viewDashboard: true,
    decideApplicants: false,
    setInitialRank: false,
    editMembersAndScore: false,
    promoteMembers: false,
    deleteMembers: false,
    manageSystemSettings: false,
  },
};

export interface ExecUser {
  id?: string;
  uid: string;
  email: string;
  displayName: string;
  initials: string;
  photoURL: string;
  robloxName: string;
  discordName: string;
  agency: string;
  role: ExecRole;
  status: ExecStatus;
  notifyNewApplicants: boolean;
  notifyGoogleRequests: boolean;
  requestedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtLabel?: string;
}

export interface AdminAccount {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  role: ActiveRole;
  status: 'active' | 'inactive';
  isOwner?: boolean;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ApplicantRecord {
  id: string;
  applicantCode: string;
  timestampLabel: string;
  robloxName: string;
  discordName: string;
  robloxProfileUrl?: string;
  agency: string;
  equipment?: string;
  status: ApplicantStatus;
  initialRank?: string;
  initialAffiliation?: string;
  decisionBy?: string;
  decisionNote?: string;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MemberRecord {
  id: string;
  memberCode: string;
  robloxName: string;
  discordName: string;
  robloxProfileUrl?: string;
  equipment?: string;
  agency: string;
  affiliation: string;
  rank: string;
  score: number;
  status: MemberStatus;
  sourceApplicantId?: string;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HistoryLogRecord {
  id: string;
  timestampLabel: string;
  robloxName: string;
  action: HistoryAction;
  detail: string;
  performedBy: string;
  performedByRole: ActiveRole;
  performedByUid: string;
  createdAt?: unknown;
}

export interface SystemConfigRecord {
  agencies: string[];
  ranks: string[];
  affiliations: string[];
  statuses: string[];
  sheetsConnected: boolean;
  sheetsUrl?: string;
  updatedByUid: string;
  updatedAt?: unknown;
}

export const ROLE_LABELS: Record<ActiveRole, string> = {
  command: 'ระดับสั่งการ · Command',
  operations: 'ระดับปฏิบัติการ · Operations',
  directorate: 'ระดับอำนวยการ · Read-Only',
};

export const ROLE_SHORT_TH: Record<ActiveRole, string> = {
  command: 'ระดับสั่งการ (Command)',
  operations: 'ระดับปฏิบัติการ (Operations)',
  directorate: 'ระดับอำนวยการ (Directorate)',
};

export const APPS_SCRIPT_DEPLOYMENT_ID =
  'AKfycbyDQEba660-rvwojiAB7A_xNH6khGHjtpcbOcVVh6wb_rTseKCWwcPoF15oUcKZQCGqjQ';

export const DEFAULT_APPS_SCRIPT_URL = `https://script.google.com/macros/s/${APPS_SCRIPT_DEPLOYMENT_ID}/exec`;

export function normalizeAppsScriptUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return DEFAULT_APPS_SCRIPT_URL;
  if (/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_\-]+\/exec/i.test(trimmed)) {
    return trimmed.split('?')[0];
  }
  if (/^[A-Za-z0-9_\-]{30,}$/.test(trimmed)) {
    return `https://script.google.com/macros/s/${trimmed}/exec`;
  }
  return trimmed.split('?')[0];
}

export const DEFAULT_CONFIG: Omit<SystemConfigRecord, 'updatedByUid' | 'updatedAt'> = {
  agencies: ['Royal Thai Navy', 'Royal Thai Police'],
  ranks: ['พลทหารเรือ', 'จ่าตรี', 'จ่าเอก', 'เรือตรี', 'เรือโท', 'เรือเอก', 'ร.ต.ต.', 'ร.ต.ท.', 'ร.ต.อ.'],
  affiliations: [
    'กองเรือยุทธการ',
    'หน่วยบัญชาการนาวิกโยธิน',
    'กองบัญชาการตำรวจนครบาล',
    'กองบัญชาการตำรวจสอบสวนกลาง',
  ],
  statuses: ['รอตรวจสอบ', 'กำลังดำเนินการ', 'ผ่าน', 'ไม่ผ่าน', 'ยกเลิกการสมัคร'],
  sheetsConnected: true,
  sheetsUrl: DEFAULT_APPS_SCRIPT_URL,
};

export function formatThaiTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function formatIsoShortTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'ผบ';
  // Remove Thai rank prefixes for cleaner initials
  const cleaned = trimmed.replace(/^(พล\.ร\.ต\.|พล\.ต\.ต\.|น\.อ\.|พ\.ต\.อ\.|ร\.ต\.อ\.|ร\.ต\.ท\.|ร\.ต\.ต\.|ร\.ท\.)\s*/g, '');
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}
