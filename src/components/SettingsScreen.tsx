import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Award,
  Crown,
  Database,
  History,
  Lock,
  RefreshCw,
  Save,
  Server,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Table2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { isOwnerEmail, OWNER_EMAIL } from '../lib/firebase';
import { DiscordGuildsPanel, RanksMappingPanel } from './DiscordSettingsPanels';
import type {
  ActiveRole,
  AdminAccount,
  ExecUser,
  ScreenId,
  SystemConfigRecord,
} from '../types/portal';

type SettingsTab =
  | 'accounts'
  | 'discord-guilds'
  | 'ranks-mapping'
  | 'sheets-sync'
  | 'permissions-history';

interface SheetsExtraSettings {
  spreadsheetId: string;
  inputSheetName: string;
  timezone: string;
  webhookSecretConfigured: boolean;
  autoSync: boolean;
}

const SHEETS_EXTRA_STORAGE_KEY = 'rtn_rtp_sheets_extra_v1';

const DEFAULT_SHEETS_EXTRA: SheetsExtraSettings = {
  spreadsheetId: '',
  inputSheetName: 'Input',
  timezone: 'Asia/Bangkok (UTC+07:00)',
  webhookSecretConfigured: false,
  autoSync: true,
};

function loadSheetsExtra(): SheetsExtraSettings {
  try {
    const raw = window.localStorage.getItem(SHEETS_EXTRA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SheetsExtraSettings>;
      return {
        spreadsheetId: typeof parsed.spreadsheetId === 'string' ? parsed.spreadsheetId : '',
        inputSheetName:
          typeof parsed.inputSheetName === 'string' && parsed.inputSheetName.trim()
            ? parsed.inputSheetName
            : 'Input',
        timezone:
          typeof parsed.timezone === 'string' && parsed.timezone.trim()
            ? parsed.timezone
            : 'Asia/Bangkok (UTC+07:00)',
        webhookSecretConfigured: Boolean(parsed.webhookSecretConfigured),
        autoSync: typeof parsed.autoSync === 'boolean' ? parsed.autoSync : true,
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SHEETS_EXTRA;
}

interface SettingsScreenProps {
  effectiveRole: ActiveRole;
  pendingUsers: ExecUser[];
  approvedUsers: ExecUser[];
  adminAccounts: AdminAccount[];
  config: SystemConfigRecord;
  onApproveGoogleUser: (user: ExecUser, role: ActiveRole) => Promise<void>;
  onRejectGoogleUser: (user: ExecUser) => Promise<void>;
  onUpdateApprovedUserRole: (user: ExecUser, role: ActiveRole) => Promise<void>;
  onRevokeApprovedUser: (user: ExecUser) => Promise<void>;
  onCreateAdminAccount: (payload: {
    username: string;
    displayName: string;
    email: string;
    role: ActiveRole;
  }) => Promise<void>;
  onUpdateAdminRole: (account: AdminAccount, role: ActiveRole) => Promise<void>;
  onDeleteAdminAccount: (account: AdminAccount) => Promise<void>;
  onUpdateConfigTags: (
    field: 'agencies' | 'ranks' | 'affiliations' | 'statuses',
    values: string[]
  ) => Promise<void>;
  onSaveSheetsUrl: (rawUrlOrId: string) => Promise<void>;
  onSyncFromSheets: (mode?: 'applicants' | 'organize') => Promise<void>;
  syncingSheets?: boolean;
  onNavigate?: (screen: ScreenId) => void;
  onNotify?: (msg: string, tone?: 'success' | 'error') => void;
}

const STATUS_BADGE_MAP: Record<string, string> = {
  รอตรวจสอบ: 'bg-status-pending-bg text-on-status-pending',
  กำลังดำเนินการ: 'bg-status-progress-bg text-on-status-progress',
  ผ่าน: 'bg-status-approved-bg text-on-status-approved',
  ไม่ผ่าน: 'bg-status-rejected-bg text-on-status-rejected',
  ยกเลิกการสมัคร: 'bg-status-cancelled-bg text-on-status-cancelled',
};

export function SettingsScreen({
  effectiveRole,
  pendingUsers,
  approvedUsers,
  adminAccounts,
  config,
  onApproveGoogleUser,
  onRejectGoogleUser,
  onUpdateApprovedUserRole,
  onRevokeApprovedUser,
  onCreateAdminAccount,
  onUpdateAdminRole,
  onDeleteAdminAccount,
  onUpdateConfigTags,
  onSaveSheetsUrl,
  onSyncFromSheets,
  syncingSheets = false,
  onNavigate,
  onNotify,
}: SettingsScreenProps) {
  const isCommand = effectiveRole === 'command';
  const notify = (msg: string, tone: 'success' | 'error' = 'success') => {
    onNotify?.(msg, tone);
  };

  const [activeTab, setActiveTab] = useState<SettingsTab>('accounts');
  const [selectedRoles, setSelectedRoles] = useState<Record<string, ActiveRole | ''>>({});
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const [sheetsUrlInput, setSheetsUrlInput] = useState(config.sheetsUrl || '');
  const [savingSheetsUrl, setSavingSheetsUrl] = useState(false);

  const [sheetsExtra, setSheetsExtra] = useState<SheetsExtraSettings>(() => loadSheetsExtra());
  const [webhookSecretDraft, setWebhookSecretDraft] = useState('');

  useEffect(() => {
    setSheetsUrlInput(config.sheetsUrl || '');
  }, [config.sheetsUrl]);

  const handleSaveSheetsExtra = () => {
    if (!isCommand) return;
    const next: SheetsExtraSettings = {
      ...sheetsExtra,
      spreadsheetId: sheetsExtra.spreadsheetId.trim(),
      inputSheetName: sheetsExtra.inputSheetName.trim() || 'Input',
      webhookSecretConfigured:
        webhookSecretDraft.trim().length > 0 ? true : sheetsExtra.webhookSecretConfigured,
    };
    setSheetsExtra(next);
    setWebhookSecretDraft('');
    try {
      window.localStorage.setItem(SHEETS_EXTRA_STORAGE_KEY, JSON.stringify(next));
      notify('บันทึกการตั้งค่า Google Sheets และระบบเรียบร้อยแล้ว');
    } catch {
      notify('ไม่สามารถบันทึกการตั้งค่าในเบราว์เซอร์ได้', 'error');
    }
  };

  const [agencyInput, setAgencyInput] = useState('');
  const [rankInput, setRankInput] = useState('');
  const [affInput, setAffInput] = useState('');
  const [statusInput, setStatusInput] = useState('');

  const [addAdminOpen, setAddAdminOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<ActiveRole>('operations');
  const [busy, setBusy] = useState(false);

  const handleSaveSheets = async () => {
    if (!isCommand || !sheetsUrlInput.trim()) return;
    setSavingSheetsUrl(true);
    try {
      await onSaveSheetsUrl(sheetsUrlInput.trim());
    } finally {
      setSavingSheetsUrl(false);
    }
  };

  const handleAddTag = async (
    field: 'agencies' | 'ranks' | 'affiliations' | 'statuses',
    raw: string,
    clear: () => void
  ) => {
    const val = raw.trim();
    if (!val || !isCommand) return;
    if (config[field].includes(val)) {
      clear();
      return;
    }
    await onUpdateConfigTags(field, [...config[field], val]);
    clear();
  };

  const handleRemoveTag = async (
    field: 'agencies' | 'ranks' | 'affiliations' | 'statuses',
    val: string
  ) => {
    if (!isCommand) return;
    await onUpdateConfigTags(
      field,
      config[field].filter((item) => item !== val)
    );
  };

  const handleApprove = async (user: ExecUser) => {
    const chosen = selectedRoles[user.uid];
    if (!chosen) return;
    setBusy(true);
    setBusyUserId(user.uid);
    try {
      await onApproveGoogleUser(user, chosen);
      setSelectedRoles((prev) => {
        const next = { ...prev };
        delete next[user.uid];
        return next;
      });
    } finally {
      setBusy(false);
      setBusyUserId(null);
    }
  };

  const handleReject = async (user: ExecUser) => {
    setBusy(true);
    setBusyUserId(user.uid);
    try {
      await onRejectGoogleUser(user);
    } finally {
      setBusy(false);
      setBusyUserId(null);
    }
  };

  const handleRevokeApproved = async (user: ExecUser) => {
    setBusy(true);
    setBusyUserId(user.uid);
    try {
      await onRevokeApprovedUser(user);
    } finally {
      setBusy(false);
      setBusyUserId(null);
    }
  };

  const handleCreateAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newDisplayName.trim()) return;
    setBusy(true);
    try {
      await onCreateAdminAccount({
        username: newUsername.trim(),
        displayName: newDisplayName.trim(),
        email: newEmail.trim(),
        role: newRole,
      });
      setNewUsername('');
      setNewDisplayName('');
      setNewEmail('');
      setNewRole('operations');
      setAddAdminOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const visiblePendingUsers = pendingUsers.filter((u) => !isOwnerEmail(u.email));
  const activePending = visiblePendingUsers;
  const visibleApprovedUsers = approvedUsers.filter((u) => !isOwnerEmail(u.email));
  const approvedEmailSet = new Set(
    visibleApprovedUsers.map((u) => u.email.trim().toLowerCase()).filter(Boolean)
  );
  const nonOwnerAccounts = adminAccounts.filter(
    (acc) =>
      !isOwnerEmail(acc.email) &&
      (!acc.email || !approvedEmailSet.has(acc.email.trim().toLowerCase()))
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Restricted Banner for Non-Command Roles */}
      {!isCommand && (
        <div className="glass-panel rounded-2xl p-5 border border-on-status-rejected/40 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-status-rejected-bg text-on-status-rejected flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-on-surface">
              จำกัดสิทธิ์การเข้าถึง (Restricted · Command Only)
            </h2>
            <p className="text-sm text-on-surface-variant mt-0.5">
              หน้าตั้งค่าระบบ บัญชีผู้บริหาร และการเชื่อมต่อ Google Sheets / Firebase สงวนสิทธิ์เฉพาะ{' '}
              <span className="text-on-status-rejected font-medium">ระดับสั่งการ (Command)</span>{' '}
              เท่านั้น
            </p>
          </div>
        </div>
      )}

      <div
        className={`flex flex-col gap-4 transition-opacity ${
          !isCommand ? 'opacity-45 pointer-events-none select-none' : ''
        }`}
      >
        {/* 5-Tab Frosted Glass Navigation Bar */}
        <nav
          aria-label="หมวดหมู่การตั้งค่าระบบ"
          className="glass-panel rounded-2xl p-2 flex flex-wrap items-center gap-2"
        >
          {(
            [
              {
                id: 'accounts' as SettingsTab,
                label: 'บัญชีผู้บริหาร',
                icon: Users,
                badge: activePending.length > 0 ? activePending.length : undefined,
              },
              {
                id: 'discord-guilds' as SettingsTab,
                label: 'เซิร์ฟเวอร์ Discord',
                icon: Server,
              },
              {
                id: 'ranks-mapping' as SettingsTab,
                label: 'จัดการยศ & Role ID',
                icon: Award,
              },
              {
                id: 'sheets-sync' as SettingsTab,
                label: 'Google Sheets & ระบบ',
                icon: SlidersHorizontal,
              },
              {
                id: 'permissions-history' as SettingsTab,
                label: 'กำหนดสิทธิ์ & ประวัติ',
                icon: ShieldCheck,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'glass-pill text-on-surface hover:bg-primary-container/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {'badge' in tab && tab.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-white/25 text-on-primary'
                        : 'bg-status-pending-bg text-on-status-pending'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Tab 1: Accounts (Pending Google Approval Queue + Active Admin Accounts) */}
        {activeTab === 'accounts' && (
        <section className="glass-panel rounded-2xl overflow-hidden border border-accent-cyan/30">
          <div className="px-6 py-4 border-b border-outline-variant/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <UserCheck className="w-5 h-5 text-accent-cyan" />
                <h2 className="text-lg font-semibold text-on-surface">
                  คำขอเข้าสู่ระบบด้วย Google (รออนุมัติ)
                </h2>
                <span className="px-3 py-0.5 rounded-full bg-status-pending-bg text-on-status-pending text-xs font-semibold tabular-nums">
                  {activePending.length > 0 ? `${activePending.length} รออนุมัติ` : 'ครบถ้วนแล้ว'}
                </span>
              </div>
              <p className="text-xs text-accent-cyan">
                ระบบจะเปิดสิทธิ์เฉพาะฟังก์ชันของระดับที่เลือกให้เท่านั้น
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="border-b border-outline-variant/40">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                    ผู้ขอเข้าใช้งาน (Google Account)
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                    วัน-เวลาที่ส่งคำขอ
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                    กำหนดระดับสิทธิ์ (Role)
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-medium text-on-surface-variant text-right"
                  >
                    การอนุมัติ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {visiblePendingUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-6 py-8 text-center text-sm text-on-surface-variant"
                    >
                      ยังไม่มีคำขอเข้าสู่ระบบด้วย Google ที่รอการอนุมัติ
                    </td>
                  </tr>
                ) : (
                  visiblePendingUsers.map((user) => {
                    const isRowBusy = busyUserId === user.uid;
                    const chosenRole = selectedRoles[user.uid] || '';
                    return (
                      <tr key={user.uid} className="hover:bg-surface-container/70 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-primary/80 border border-accent-cyan/40 text-on-primary flex items-center justify-center text-xs font-medium shrink-0 overflow-hidden">
                              {user.photoURL ? (
                                <img
                                  src={user.photoURL}
                                  alt={user.displayName}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                user.initials || 'ผบ'
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-on-surface">
                                {user.displayName}
                              </p>
                              <p className="font-mono text-xs text-on-surface-variant">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                            {user.createdAtLabel || 'ล่าสุด'}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <select
                            aria-label={`เลือกระดับสิทธิ์ของ ${user.displayName}`}
                            disabled={!isCommand || isRowBusy}
                            value={chosenRole}
                            onChange={(e) =>
                              setSelectedRoles((prev) => ({
                                ...prev,
                                [user.uid]: e.target.value as ActiveRole | '',
                              }))
                            }
                            className="glass-input px-3 py-1.5 rounded-xl text-sm text-on-surface disabled:opacity-50"
                          >
                            <option className="bg-surface text-on-surface" value="">
                              -- เลือกระดับสิทธิ์ --
                            </option>
                            <option className="bg-surface text-on-surface" value="command">
                              ระดับสั่งการ (ทำได้ทุกอย่าง)
                            </option>
                            <option className="bg-surface text-on-surface" value="operations">
                              ระดับปฏิบัติการ (อนุมัติ/ไม่อนุมัติผู้สมัครเท่านั้น)
                            </option>
                            <option className="bg-surface text-on-surface" value="directorate">
                              ระดับอำนวยการ (ดูข้อมูลอย่างเดียว)
                            </option>
                          </select>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={!isCommand || !chosenRole || busy}
                              onClick={() => void handleApprove(user)}
                              className="px-3 py-1.5 rounded-xl bg-success hover:bg-emerald-800 text-on-success text-xs font-medium disabled:opacity-40 transition-colors"
                            >
                              {isRowBusy ? 'กำลังบันทึก...' : 'อนุมัติ'}
                            </button>
                            <button
                              type="button"
                              disabled={!isCommand || busy}
                              onClick={() => void handleReject(user)}
                              className="px-3 py-1.5 rounded-xl bg-status-rejected-bg hover:bg-error text-on-status-rejected hover:text-on-error text-xs font-medium transition-colors"
                            >
                              ปฏิเสธ
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        )}

        {/* Tab 1 cont.: Admin Accounts & Role Assignment */}
        {activeTab === 'accounts' && (
        <section className="glass-panel rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-outline-variant/40 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-on-surface">
                บัญชีผู้บริหารและสิทธิ์ (ใช้งานอยู่)
              </h2>
              <p className="text-xs text-on-surface-variant">
                รายชื่อผู้บริหารที่ได้รับอนุมัติแล้วทั้งหมด ({1 + visibleApprovedUsers.length + nonOwnerAccounts.length} บัญชี) — กำหนดระดับสิทธิ์ 3 ระดับ: สั่งการ, ปฏิบัติการ, อำนวยการ
              </p>
            </div>
            <button
              type="button"
              disabled={!isCommand}
              onClick={() => setAddAdminOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-medium"
            >
              <UserPlus className="w-4 h-4" />
              <span>เพิ่มผู้บริหาร</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="border-b border-outline-variant/40">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                    Username
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                    ชื่อผู้บริหาร
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                    ระดับสิทธิ์ (Role)
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-medium text-on-surface-variant text-right"
                  >
                    จัดการ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {/* Pinned Permanent Owner Account */}
                <tr className="bg-status-pending-bg/45 hover:bg-status-pending-bg/65 transition-colors">
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-mono text-xs font-semibold text-on-status-pending">
                        {OWNER_EMAIL}
                      </span>
                      <span className="text-[11px] text-on-surface-variant">
                        บัญชีหลักถาวร (Permanent Owner)
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-on-surface">
                        เจ้าของระบบ (Super Admin)
                      </span>
                      <span className="owner-badge-glow inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-on-primary text-[11px] font-semibold whitespace-nowrap">
                        <Crown className="w-3 h-3 text-status-pending-bg shrink-0" />
                        <span>ระดับสั่งการ · เจ้าของระบบ (Owner)</span>
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <select
                        aria-label="สิทธิ์ของเจ้าของระบบ (ล็อกถาวร)"
                        disabled
                        value="command"
                        className="glass-input px-3 py-1.5 rounded-xl text-sm text-on-surface opacity-75 cursor-not-allowed"
                      >
                        <option className="bg-surface text-on-surface" value="command">
                          ระดับสั่งการ (Command / Owner)
                        </option>
                      </select>
                      <Lock
                        className="w-3.5 h-3.5 text-on-status-pending shrink-0"
                        aria-label="ล็อกระดับสิทธิ์"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-right">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-status-pending-bg border border-warning/40 text-on-status-pending text-xs font-medium whitespace-nowrap">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>ป้องกันการลบ</span>
                    </span>
                  </td>
                </tr>

                {visibleApprovedUsers.map((user) => {
                  const userRole: ActiveRole =
                    user.role === 'command' ||
                    user.role === 'operations' ||
                    user.role === 'directorate'
                      ? user.role
                      : 'directorate';
                  return (
                    <tr key={`usr-${user.uid}`} className="hover:bg-surface-container/70 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-primary/80 border border-accent-cyan/40 text-on-primary flex items-center justify-center text-[11px] font-medium shrink-0 overflow-hidden">
                            {user.photoURL ? (
                              <img
                                src={user.photoURL}
                                alt={user.displayName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              user.initials || 'ผบ'
                            )}
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <span className="font-mono text-xs text-accent-cyan">{user.email}</span>
                            <span className="text-[11px] text-on-status-approved">Google · ใช้งานอยู่</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-sm font-medium text-on-surface">
                          {user.displayName}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <select
                          aria-label={`สิทธิ์ของ ${user.displayName}`}
                          disabled={!isCommand || busyUserId === user.uid}
                          value={userRole}
                          onChange={(e) =>
                            void onUpdateApprovedUserRole(user, e.target.value as ActiveRole)
                          }
                          className="glass-input px-3 py-1.5 rounded-xl text-sm text-on-surface"
                        >
                          <option className="bg-surface text-on-surface" value="command">
                            ระดับสั่งการ (Command)
                          </option>
                          <option className="bg-surface text-on-surface" value="operations">
                            ระดับปฏิบัติการ (Operations)
                          </option>
                          <option className="bg-surface text-on-surface" value="directorate">
                            ระดับอำนวยการ (Directorate)
                          </option>
                        </select>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <button
                          type="button"
                          disabled={!isCommand || busyUserId === user.uid}
                          onClick={() => void handleRevokeApproved(user)}
                          className="px-3 py-1.5 bg-status-rejected-bg hover:bg-error text-on-status-rejected hover:text-on-error rounded-xl text-xs font-medium transition-colors disabled:opacity-50"
                        >
                          ระงับสิทธิ์
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {visibleApprovedUsers.length === 0 && nonOwnerAccounts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-6 py-6 text-center text-xs text-on-surface-variant"
                    >
                      ยังไม่มีรายชื่อบัญชีผู้บริหารเพิ่มเติม (นอกจากบัญชีเจ้าของระบบ)
                    </td>
                  </tr>
                ) : (
                  nonOwnerAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-surface-container/70 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono text-xs text-accent-cyan">{acc.username}</span>
                          {acc.email && (
                            <span className="font-mono text-[11px] text-on-surface-variant">
                              {acc.email}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-sm font-medium text-on-surface">
                          {acc.displayName}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <select
                          aria-label={`สิทธิ์ของ ${acc.displayName}`}
                          disabled={!isCommand}
                          value={acc.role}
                          onChange={(e) =>
                            onUpdateAdminRole(acc, e.target.value as ActiveRole)
                          }
                          className="glass-input px-3 py-1.5 rounded-xl text-sm text-on-surface"
                        >
                          <option className="bg-surface text-on-surface" value="command">
                            ระดับสั่งการ (Command)
                          </option>
                          <option className="bg-surface text-on-surface" value="operations">
                            ระดับปฏิบัติการ (Operations)
                          </option>
                          <option className="bg-surface text-on-surface" value="directorate">
                            ระดับอำนวยการ (Directorate)
                          </option>
                        </select>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <button
                          type="button"
                          disabled={!isCommand}
                          onClick={() => onDeleteAdminAccount(acc)}
                          className="px-3 py-1.5 bg-status-rejected-bg hover:bg-error text-on-status-rejected hover:text-on-error rounded-xl text-xs font-medium transition-colors"
                        >
                          ลบ
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        )}

        {/* Tab 2: Multi-Guild Discord Servers */}
        {activeTab === 'discord-guilds' && (
          <DiscordGuildsPanel
            agencies={config.agencies}
            isCommand={isCommand}
            onNotify={notify}
          />
        )}

        {/* Tab 3: Ranks to Discord Role ID Mapping */}
        {activeTab === 'ranks-mapping' && (
          <RanksMappingPanel
            ranks={config.ranks}
            agencies={config.agencies}
            isCommand={isCommand}
            onNotify={notify}
          />
        )}

        {/* Tab 4: Google Sheets & System Connections + Master Data Tag Managers */}
        {activeTab === 'sheets-sync' && (
          <>
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 glass-panel rounded-2xl p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-status-approved-bg text-on-status-approved flex items-center justify-center shrink-0">
                      <Table2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-on-surface">
                        Google Sheets (Applicants Input)
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        เชื่อมต่อผ่าน Apps Script Web App URL หรือ Deployment ID และตั้งค่าพารามิเตอร์การซิงก์
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-status-approved-bg text-on-status-approved text-xs font-semibold shrink-0">
                    Connected
                  </span>
                </div>

                {/* Live Apps Script Web App URL (persisted in Firestore) */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-on-surface-variant">
                    Apps Script Web App URL หรือ Deployment ID (ใช้งานจริง)
                  </span>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      aria-label="Apps Script Web App URL หรือ Deployment ID"
                      value={sheetsUrlInput}
                      onChange={(e) => setSheetsUrlInput(e.target.value)}
                      disabled={!isCommand}
                      placeholder="https://script.google.com/macros/s/.../exec หรือ Deployment ID"
                      className="glass-input flex-1 px-3 py-2 rounded-xl font-mono text-xs text-on-surface placeholder:text-on-surface-variant/70"
                    />
                    <button
                      type="button"
                      disabled={!isCommand || savingSheetsUrl || !sheetsUrlInput.trim()}
                      onClick={() => void handleSaveSheets()}
                      className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-medium whitespace-nowrap disabled:opacity-50"
                    >
                      {savingSheetsUrl ? 'กำลังบันทึก...' : 'บันทึก URL'}
                    </button>
                    <button
                      type="button"
                      disabled={!isCommand || syncingSheets}
                      onClick={() => void onSyncFromSheets('organize')}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl glass-pill hover:bg-primary-container/50 text-on-surface text-xs font-medium whitespace-nowrap disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${syncingSheets ? 'animate-spin' : ''}`} />
                      <span>{syncingSheets ? 'กำลังซิงก์...' : 'ทดสอบ & ซิงก์'}</span>
                    </button>
                  </div>
                </div>

                {/* Additional Sync Parameters (persisted locally) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-outline-variant/40">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-on-surface-variant">
                      Spreadsheet ID / ลิงก์ชีต (อ้างอิง)
                    </span>
                    <input
                      type="text"
                      disabled={!isCommand}
                      value={sheetsExtra.spreadsheetId}
                      onChange={(e) =>
                        setSheetsExtra((prev) => ({ ...prev, spreadsheetId: e.target.value }))
                      }
                      placeholder="ระบุ Spreadsheet ID หรือ URL"
                      className="glass-input px-3 py-2 rounded-xl font-mono text-xs text-on-surface placeholder:text-on-surface-variant/60"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-on-surface-variant">ชื่อแผ่นงานรับสมัคร (Input Sheet)</span>
                    <input
                      type="text"
                      disabled={!isCommand}
                      value={sheetsExtra.inputSheetName}
                      onChange={(e) =>
                        setSheetsExtra((prev) => ({ ...prev, inputSheetName: e.target.value }))
                      }
                      placeholder="Input"
                      className="glass-input px-3 py-2 rounded-xl text-xs text-on-surface"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-on-surface-variant">เขตเวลา (Timezone)</span>
                    <select
                      disabled={!isCommand}
                      value={sheetsExtra.timezone}
                      onChange={(e) =>
                        setSheetsExtra((prev) => ({ ...prev, timezone: e.target.value }))
                      }
                      className="glass-input px-3 py-2 rounded-xl text-xs text-on-surface"
                    >
                      <option value="Asia/Bangkok (UTC+07:00)">Asia/Bangkok (UTC+07:00)</option>
                      <option value="UTC">UTC</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-on-surface-variant">
                      Webhook Secret Key{' '}
                      {sheetsExtra.webhookSecretConfigured && (
                        <span className="text-on-status-approved font-medium">(ตั้งค่าไว้แล้ว)</span>
                      )}
                    </span>
                    <input
                      type="password"
                      autoComplete="off"
                      disabled={!isCommand}
                      value={webhookSecretDraft}
                      onChange={(e) => setWebhookSecretDraft(e.target.value)}
                      placeholder="กรอก Secret Key ใหม่ (ไม่แสดงค่าเดิม)"
                      className="glass-input px-3 py-2 rounded-xl font-mono text-xs text-on-surface placeholder:text-on-surface-variant/60"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <label className="inline-flex items-center gap-2.5 text-xs text-on-surface cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!isCommand}
                      checked={sheetsExtra.autoSync}
                      onChange={(e) =>
                        setSheetsExtra((prev) => ({ ...prev, autoSync: e.target.checked }))
                      }
                      className="w-4 h-4 rounded accent-primary"
                    />
                    <span>เปิดใช้งานการซิงก์ข้อมูลอัตโนมัติ (Auto-sync)</span>
                  </label>
                  <button
                    type="button"
                    disabled={!isCommand}
                    onClick={handleSaveSheetsExtra}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-medium disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>บันทึกการตั้งค่า</span>
                  </button>
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-status-pending-bg text-on-status-pending flex items-center justify-center shrink-0">
                      <Database className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-on-surface">
                        Firebase Firestore
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        ฐานข้อมูลสมาชิก ประวัติ และค่าตั้งต้น
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-status-approved-bg text-on-status-approved text-xs font-semibold shrink-0">
                    Connected
                  </span>
                </div>
                <div className="rounded-xl bg-surface-container/60 border border-outline-variant/40 p-3 flex flex-col gap-1.5 text-xs text-on-surface-variant">
                  <div className="flex items-center justify-between">
                    <span>บัญชีผู้บริหารใช้งาน</span>
                    <span className="font-mono font-semibold text-on-surface tabular-nums">
                      {1 + visibleApprovedUsers.length + nonOwnerAccounts.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>คำขอรออนุมัติ</span>
                    <span className="font-mono font-semibold text-on-surface tabular-nums">
                      {activePending.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>หน่วยงาน / ชั้นยศ</span>
                    <span className="font-mono font-semibold text-on-surface tabular-nums">
                      {config.agencies.length} / {config.ranks.length}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Tag/Chip Managers (Firestore-backed Master Data) */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Agencies */}
          <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3">
            <h3 className="text-base font-semibold text-on-surface">หน่วยงาน (Agencies)</h3>
            <div className="flex flex-wrap gap-2">
              {config.agencies.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill text-xs font-medium"
                >
                  {item}
                  <button
                    type="button"
                    aria-label={`ลบ ${item}`}
                    onClick={() => handleRemoveTag('agencies', item)}
                    className="text-on-surface-variant hover:text-on-error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={agencyInput}
                onChange={(e) => setAgencyInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag('agencies', agencyInput, () => setAgencyInput(''));
                  }
                }}
                placeholder="เพิ่มหน่วยงานใหม่..."
                className="glass-input flex-1 px-3 py-1.5 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/70"
              />
              <button
                type="button"
                onClick={() => handleAddTag('agencies', agencyInput, () => setAgencyInput(''))}
                className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-medium"
              >
                เพิ่ม
              </button>
            </div>
          </div>

          {/* Ranks */}
          <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3">
            <h3 className="text-base font-semibold text-on-surface">ชั้นยศ (Ranks)</h3>
            <div className="flex flex-wrap gap-2">
              {config.ranks.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill text-xs font-medium"
                >
                  {item}
                  <button
                    type="button"
                    aria-label={`ลบ ${item}`}
                    onClick={() => handleRemoveTag('ranks', item)}
                    className="text-on-surface-variant hover:text-on-error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={rankInput}
                onChange={(e) => setRankInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag('ranks', rankInput, () => setRankInput(''));
                  }
                }}
                placeholder="เพิ่มชั้นยศใหม่..."
                className="glass-input flex-1 px-3 py-1.5 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/70"
              />
              <button
                type="button"
                onClick={() => handleAddTag('ranks', rankInput, () => setRankInput(''))}
                className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-medium"
              >
                เพิ่ม
              </button>
            </div>
          </div>

          {/* Affiliations */}
          <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3">
            <h3 className="text-base font-semibold text-on-surface">สังกัด (Affiliations)</h3>
            <div className="flex flex-wrap gap-2">
              {config.affiliations.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill text-xs font-medium"
                >
                  {item}
                  <button
                    type="button"
                    aria-label={`ลบ ${item}`}
                    onClick={() => handleRemoveTag('affiliations', item)}
                    className="text-on-surface-variant hover:text-on-error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={affInput}
                onChange={(e) => setAffInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag('affiliations', affInput, () => setAffInput(''));
                  }
                }}
                placeholder="เพิ่มสังกัดใหม่..."
                className="glass-input flex-1 px-3 py-1.5 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/70"
              />
              <button
                type="button"
                onClick={() => handleAddTag('affiliations', affInput, () => setAffInput(''))}
                className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-medium"
              >
                เพิ่ม
              </button>
            </div>
          </div>

          {/* Statuses */}
          <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3">
            <h3 className="text-base font-semibold text-on-surface">สถานะใบสมัคร (Statuses)</h3>
            <div className="flex flex-wrap gap-2">
              {config.statuses.map((item) => (
                <span
                  key={item}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                    STATUS_BADGE_MAP[item] || 'bg-status-cancelled-bg text-on-status-cancelled'
                  }`}
                >
                  {item}
                  <button
                    type="button"
                    aria-label={`ลบ ${item}`}
                    onClick={() => handleRemoveTag('statuses', item)}
                    className="opacity-70 hover:opacity-100"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={statusInput}
                onChange={(e) => setStatusInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag('statuses', statusInput, () => setStatusInput(''));
                  }
                }}
                placeholder="เพิ่มสถานะใหม่..."
                className="glass-input flex-1 px-3 py-1.5 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/70"
              />
              <button
                type="button"
                onClick={() => handleAddTag('statuses', statusInput, () => setStatusInput(''))}
                className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-medium"
              >
                เพิ่ม
              </button>
            </div>
          </div>
        </section>
          </>
        )}

        {/* Tab 5: Permissions & History Navigation Cards */}
        {activeTab === 'permissions-history' && (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                id: 'role-permissions' as ScreenId,
                title: 'กำหนดสิทธิ์แต่ละระดับ',
                description:
                  'ปรับสิทธิ์การเข้าถึงและปุ่มการทำงานของระดับสั่งการ ปฏิบัติการ และอำนวยการ',
                icon: ShieldCheck,
                badge: 'RBAC Policy',
              },
              {
                id: 'access-matrix' as ScreenId,
                title: 'ตารางสิทธิ์การใช้งาน',
                description:
                  'ตรวจสอบภาพรวมตารางเปรียบเทียบสิทธิ์แต่ละหน้าจอและฟังก์ชันทั้ง 3 ระดับ',
                icon: Table2,
                badge: 'Access Matrix',
              },
              {
                id: 'history' as ScreenId,
                title: 'ประวัติการดำเนินการ',
                description:
                  'ดูบันทึกย้อนหลังการอนุมัติ การแก้ไขข้อมูลสมาชิก และการเปลี่ยนสิทธิ์ทั้งหมด',
                icon: History,
                badge: 'Audit Log',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate?.(item.id)}
                  className="glass-panel rounded-2xl p-5 text-left flex flex-col gap-4 hover:border-primary/50 hover:bg-surface/80 transition-all group"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full glass-pill text-[11px] font-medium text-on-surface-variant">
                      {item.badge}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-base font-semibold text-on-surface">{item.title}</h3>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary mt-auto group-hover:translate-x-0.5 transition-transform">
                    <span>เปิดหน้านี้</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              );
            })}
          </section>
        )}
      </div>

      {/* Add Executive Modal */}
      {addAdminOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-canvas-slate/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleCreateAdmin}
            className="glass-panel-lg rounded-[20px] max-w-md w-full overflow-hidden"
          >
            <header className="px-6 py-4 border-b border-outline-variant/40 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-on-surface">เพิ่มบัญชีผู้บริหาร</h2>
              <button
                type="button"
                onClick={() => setAddAdminOpen(false)}
                className="w-9 h-9 rounded-xl glass-pill flex items-center justify-center text-on-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </header>
            <div className="p-6 flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Username</span>
                <input
                  required
                  maxLength={60}
                  pattern="[a-zA-Z0-9_.\-]+"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="cmd_username"
                  className="glass-input px-3 py-2 rounded-xl font-mono text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">ชื่อผู้บริหาร</span>
                <input
                  required
                  maxLength={100}
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  placeholder="น.ท. ตัวอย่าง"
                  className="glass-input px-3 py-2 rounded-xl text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">อีเมล (ถ้ามี)</span>
                <input
                  type="email"
                  maxLength={160}
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="glass-input px-3 py-2 rounded-xl font-mono text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">ระดับสิทธิ์</span>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as ActiveRole)}
                  className="glass-input px-3 py-2 rounded-xl text-sm text-on-surface"
                >
                  <option className="bg-surface text-on-surface" value="command">
                    ระดับสั่งการ (Command)
                  </option>
                  <option className="bg-surface text-on-surface" value="operations">
                    ระดับปฏิบัติการ (Operations)
                  </option>
                  <option className="bg-surface text-on-surface" value="directorate">
                    ระดับอำนวยการ (Directorate)
                  </option>
                </select>
              </label>
            </div>
            <footer className="px-6 py-4 border-t border-outline-variant/40 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setAddAdminOpen(false)}
                className="px-4 py-2 glass-pill rounded-xl text-sm text-on-surface"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 bg-primary hover:bg-primary-hover rounded-xl text-sm font-medium text-on-primary disabled:opacity-60"
              >
                เพิ่มผู้บริหาร
              </button>
            </footer>
          </form>
        </div>
      )}
    </div>
  );
}
