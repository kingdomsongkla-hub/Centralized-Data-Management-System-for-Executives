import { useEffect, useState, type FormEvent } from 'react';
import {
  Crown,
  Database,
  Lock,
  RefreshCw,
  ShieldAlert,
  Table2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { isOwnerEmail, OWNER_EMAIL } from '../lib/firebase';
import type {
  ActiveRole,
  AdminAccount,
  ExecUser,
  SystemConfigRecord,
} from '../types/portal';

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
}: SettingsScreenProps) {
  const isCommand = effectiveRole === 'command';

  const [selectedRoles, setSelectedRoles] = useState<Record<string, ActiveRole | ''>>({});
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const [sheetsUrlInput, setSheetsUrlInput] = useState(config.sheetsUrl || '');
  const [savingSheetsUrl, setSavingSheetsUrl] = useState(false);

  useEffect(() => {
    setSheetsUrlInput(config.sheetsUrl || '');
  }, [config.sheetsUrl]);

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
        {/* Section 0: Google Account Approval Queue */}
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

        {/* Section 1: Data Source Connections */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-status-approved-bg text-on-status-approved flex items-center justify-center shrink-0">
                  <Table2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-semibold text-on-surface">
                    Google Sheets (Applicants Input)
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    เชื่อมต่อผ่าน Apps Script Web App URL หรือ Deployment ID
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-status-approved-bg text-on-status-approved text-xs font-semibold shrink-0">
                Connected
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                aria-label="Apps Script Web App URL หรือ Deployment ID"
                value={sheetsUrlInput}
                onChange={(e) => setSheetsUrlInput(e.target.value)}
                disabled={!isCommand}
                placeholder="https://script.google.com/macros/s/.../exec หรือ Deployment ID"
                className="glass-input flex-1 px-3 py-1.5 rounded-xl font-mono text-xs text-on-surface placeholder:text-on-surface-variant/70"
              />
              <button
                type="button"
                disabled={!isCommand || savingSheetsUrl || !sheetsUrlInput.trim()}
                onClick={() => void handleSaveSheets()}
                className="px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-medium whitespace-nowrap disabled:opacity-50"
              >
                {savingSheetsUrl ? 'กำลังบันทึก...' : 'บันทึก URL'}
              </button>
              <button
                type="button"
                disabled={!isCommand || syncingSheets}
                onClick={() => void onSyncFromSheets('organize')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl glass-pill hover:bg-primary-container/50 text-on-surface text-xs font-medium whitespace-nowrap disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingSheets ? 'animate-spin' : ''}`} />
                <span>{syncingSheets ? 'กำลังซิงก์...' : 'ซิงก์ทันที'}</span>
              </button>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-status-pending-bg text-on-status-pending flex items-center justify-center shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <p className="text-base font-semibold text-on-surface">
                  Firebase Firestore (Members &amp; Config)
                </p>
                <p className="text-xs text-on-surface-variant">
                  ฐานข้อมูลสมาชิก ประวัติ และค่าตั้งต้น
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-status-approved-bg text-on-status-approved text-xs font-semibold">
              Connected
            </span>
          </div>
        </section>

        {/* Section 2: Admin Accounts & Role Assignment */}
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

        {/* Section 3: Tag/Chip Managers */}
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
