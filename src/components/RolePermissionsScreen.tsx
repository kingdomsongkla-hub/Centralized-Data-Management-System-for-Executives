import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  EyeOff,
  RotateCcw,
  Save,
  ShieldAlert,
  UserCog,
  X,
} from 'lucide-react';
import {
  DEFAULT_ROLE_PERMISSIONS,
  type ActiveRole,
  type RolePermissionKey,
  type RolePermissionsConfig,
} from '../types/portal';

interface RolePermissionsScreenProps {
  effectiveRole: ActiveRole;
  permissions: RolePermissionsConfig;
  onSavePermissions: (next: RolePermissionsConfig) => Promise<void>;
}

const CAPABILITY_ROWS: Array<{
  key: RolePermissionKey;
  title: string;
  description: string;
  lockOthersOff?: boolean;
}> = [
  {
    key: 'viewDashboard',
    title: 'ดูภาพรวม KPI และคิวผู้สมัคร',
    description: 'เข้าถึงหน้า Dashboard, Applicants และ History Log',
  },
  {
    key: 'decideApplicants',
    title: 'อนุมัติ / ไม่อนุมัติผู้สมัคร (Google Sheets)',
    description: 'กดเปลี่ยนสถานะใบสมัคร ผ่าน / ไม่ผ่าน / กำลังดำเนินการ',
  },
  {
    key: 'setInitialRank',
    title: 'กำหนดยศเริ่มต้น และสังกัดตอนรับเข้า',
    description: 'เลือกยศเริ่มต้นและสังกัดในหน้าต่างรายละเอียดผู้สมัคร',
  },
  {
    key: 'editMembersAndScore',
    title: 'แก้ไขข้อมูลสมาชิก และปรับคะแนน',
    description: 'แก้ไขชื่อ Roblox/Discord อุปกรณ์ และคะแนนสะสมใน Firebase',
  },
  {
    key: 'promoteMembers',
    title: 'ปรับขั้น / เลื่อนยศ / ลดยศสมาชิก',
    description: 'เปลี่ยนชั้นยศและสังกัดของสมาชิกที่ผ่านการคัดเลือกแล้ว',
  },
  {
    key: 'deleteMembers',
    title: 'ลบสมาชิกออกจากฐานข้อมูล Firebase',
    description: 'ลบรายชื่อสมาชิกถาวร (แสดงหน้าต่างยืนยันก่อนลบ)',
  },
  {
    key: 'manageSystemSettings',
    title: 'อนุมัติบัญชี Google และตั้งค่าระบบ',
    description: 'จัดการคำขอเข้าใช้งาน จัดการแท็ก ยศ และกำหนดสิทธิ์นี้',
    lockOthersOff: true,
  },
];

interface ToggleSwitchProps {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onToggle?: () => void;
}

function ToggleSwitch({ checked, disabled = false, label, onToggle }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={disabled ? undefined : onToggle}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-accent-cyan/40 ${
        checked
          ? 'bg-primary border-accent-cyan'
          : 'bg-outline-variant/85 border-white/20'
      } ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:brightness-110'}`}
    >
      <span
        aria-hidden="true"
        className={`inline-block h-[18px] w-[18px] rounded-full transition-transform duration-200 ${
          checked ? 'translate-x-[22px] bg-white' : 'translate-x-[2px] bg-on-surface-variant'
        }`}
      />
    </button>
  );
}

export function RolePermissionsScreen({
  effectiveRole,
  permissions,
  onSavePermissions,
}: RolePermissionsScreenProps) {
  const isCommand = effectiveRole === 'command';

  const [draft, setDraft] = useState<RolePermissionsConfig>(() => ({
    command: { ...permissions.command },
    operations: { ...permissions.operations },
    directorate: { ...permissions.directorate },
  }));
  const [saving, setSaving] = useState(false);
  const [savedToastOpen, setSavedToastOpen] = useState(false);

  useEffect(() => {
    setDraft({
      command: { ...permissions.command },
      operations: { ...permissions.operations },
      directorate: { ...permissions.directorate },
    });
  }, [permissions]);

  const togglePermission = (role: 'operations' | 'directorate', key: RolePermissionKey) => {
    if (!isCommand || key === 'manageSystemSettings') return;
    setSavedToastOpen(false);
    setDraft((prev) => ({
      ...prev,
      [role]: {
        ...prev[role],
        [key]: !prev[role][key],
      },
    }));
  };

  const handleResetDefaults = () => {
    if (!isCommand) return;
    setDraft({
      command: { ...DEFAULT_ROLE_PERMISSIONS.command },
      operations: { ...DEFAULT_ROLE_PERMISSIONS.operations },
      directorate: { ...DEFAULT_ROLE_PERMISSIONS.directorate },
    });
    setSavedToastOpen(false);
  };

  const handleSave = async () => {
    if (!isCommand) return;
    setSaving(true);
    try {
      await onSavePermissions({
        command: { ...DEFAULT_ROLE_PERMISSIONS.command },
        operations: { ...draft.operations, manageSystemSettings: false },
        directorate: { ...draft.directorate, manageSystemSettings: false },
      });
      setSavedToastOpen(true);
    } finally {
      setSaving(false);
    }
  };

  if (!isCommand) {
    return (
      <div className="glass-panel rounded-2xl p-6 border border-on-status-rejected/40 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-status-rejected-bg text-on-status-rejected flex items-center justify-center shrink-0">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-on-surface">
            จำกัดสิทธิ์การเข้าถึง (Restricted · Command Only)
          </h2>
          <p className="text-sm text-on-surface-variant mt-0.5">
            หน้ากำหนดสิทธิ์แต่ละระดับสงวนสิทธิ์และแสดงเฉพาะผู้ดูแล{' '}
            <span className="text-on-status-rejected font-medium">ระดับสั่งการ (Command)</span>{' '}
            เท่านั้น
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Command-Only Security Notice Banner */}
      <section className="glass-panel rounded-2xl p-4 sm:p-5 border border-accent-cyan/40 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-full bg-primary-container text-accent-cyan flex items-center justify-center shrink-0">
            <UserCog className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-on-surface">
              หน้ากำหนดสิทธิ์การใช้งานเฉพาะระดับสั่งการ (Command Only)
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              เปิด-ปิดความสามารถในการดู แก้ไข อนุมัติ และลบข้อมูลของแต่ละระดับสิทธิ์ได้โดยตรง การเปลี่ยนแปลงจะถูกบันทึกลง Firebase และ History Log
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-approved-bg text-on-status-approved text-xs font-semibold whitespace-nowrap shrink-0">
          <EyeOff className="w-3.5 h-3.5" />
          <span>ซ่อนจากระดับปฏิบัติการ &amp; อำนวยการ</span>
        </span>
      </section>

      {/* Save Toast */}
      {savedToastOpen && (
        <div
          role="status"
          className="glass-panel rounded-2xl px-4 py-3 border border-on-status-approved/40 bg-status-approved-bg/85 text-on-status-approved flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>บันทึกการตั้งค่าสิทธิ์ของทั้ง 3 ระดับลง Firebase เรียบร้อยแล้ว</span>
          </div>
          <button
            type="button"
            aria-label="ปิดการแจ้งเตือน"
            onClick={() => setSavedToastOpen(false)}
            className="text-on-status-approved hover:opacity-80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Interactive Role Permissions Config Table */}
      <section className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-outline-variant/40 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-on-surface">
              กำหนดสิทธิ์การแก้ไขและดำเนินการรายฟังก์ชัน
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              เลือกเปิด/ปิดสิทธิ์ในแต่ละคอลัมน์เพื่อกำหนดว่าแต่ละระดับสามารถทำอะไรได้บ้าง
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-status-pending-bg text-on-status-pending text-xs font-semibold whitespace-nowrap shrink-0">
            Firebase Config
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="border-b border-outline-variant/40">
              <tr>
                <th scope="col" className="px-5 py-3.5 min-w-[260px]">
                  <span className="text-xs font-medium text-on-surface-variant">
                    ฟังก์ชัน / การกระทำ (Action / Capability)
                  </span>
                </th>
                <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                  <span className="text-xs font-medium text-accent-cyan">
                    ระดับสั่งการ (Command)
                  </span>
                </th>
                <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                  <span className="text-xs font-medium text-on-status-progress">
                    ระดับปฏิบัติการ (Operations)
                  </span>
                </th>
                <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                  <span className="text-xs font-medium text-on-status-cancelled">
                    ระดับอำนวยการ (Directorate)
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {CAPABILITY_ROWS.map((row) => (
                <tr key={row.key} className="hover:bg-surface/30 transition-colors">
                  <td className="px-5 py-3.5">
                    <p className="text-sm font-medium text-on-surface">{row.title}</p>
                    <p className="text-xs text-on-surface-variant mt-0.5">{row.description}</p>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <div className="flex justify-center">
                      <ToggleSwitch
                        checked={true}
                        disabled={true}
                        label={`ระดับสั่งการ ${row.title}`}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <div className="flex justify-center">
                      <ToggleSwitch
                        checked={Boolean(draft.operations[row.key])}
                        disabled={Boolean(row.lockOthersOff)}
                        label={`ระดับปฏิบัติการ ${row.title}`}
                        onToggle={() => togglePermission('operations', row.key)}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <div className="flex justify-center">
                      <ToggleSwitch
                        checked={Boolean(draft.directorate[row.key])}
                        disabled={Boolean(row.lockOthersOff)}
                        label={`ระดับอำนวยการ ${row.title}`}
                        onToggle={() => togglePermission('directorate', row.key)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-on-surface-variant">
            * สิทธิ์ของ <span className="text-accent-cyan font-medium">ระดับสั่งการ</span> ถูกล็อกให้เปิดใช้งานทั้งหมดเพื่อป้องกันการล็อกระบบตัวเอง
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleResetDefaults}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl glass-pill hover:bg-surface/40 text-on-surface text-xs font-medium transition-colors disabled:opacity-60"
            >
              <RotateCcw className="w-4 h-4" />
              <span>คืนค่าเริ่มต้น</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-primary to-info hover:from-primary-hover hover:to-primary text-on-primary text-sm font-medium btn-glow transition-all disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าสิทธิ์'}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
