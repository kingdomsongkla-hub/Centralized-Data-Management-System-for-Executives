import {
  CheckCircle2,
  ClipboardCheck,
  Eye,
  History,
  LayoutDashboard,
  Lock,
  Settings,
  ShieldCheck,
  UserCircle,
  UserCog,
  Users,
} from 'lucide-react';
import type { ActiveRole } from '../types/portal';

interface AccessMatrixScreenProps {
  actualRole: ActiveRole;
  previewRole: ActiveRole | null;
  onChangePreviewRole: (role: ActiveRole | null) => void;
}

type CellKind = 'full' | 'partial' | 'readonly' | 'locked';

const CELL_STYLES: Record<CellKind, string> = {
  full: 'bg-status-approved-bg text-on-status-approved',
  partial: 'bg-status-progress-bg text-on-status-progress',
  readonly: 'bg-status-cancelled-bg text-on-status-cancelled',
  locked: 'bg-status-rejected-bg text-on-status-rejected',
};

function CellBadge({ kind, label }: { kind: CellKind; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${CELL_STYLES[kind]}`}
    >
      {kind === 'full' || kind === 'partial' ? (
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      ) : kind === 'readonly' ? (
        <Eye className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <Lock className="w-3.5 h-3.5 shrink-0" />
      )}
      <span>{label}</span>
    </span>
  );
}

export function AccessMatrixScreen({
  actualRole,
  previewRole,
  onChangePreviewRole,
}: AccessMatrixScreenProps) {
  const effectiveRole = previewRole ?? actualRole;

  const rows = [
    {
      icon: LayoutDashboard,
      iconColor: 'text-accent-cyan',
      title: 'Dashboard (ภาพรวมผู้บริหาร)',
      subtitle: 'KPI สถิติรวม และรายชื่อผู้สมัครล่าสุด',
      command: { kind: 'full' as CellKind, label: 'ดูข้อมูลทั้งหมด' },
      operations: { kind: 'full' as CellKind, label: 'ดูข้อมูลทั้งหมด' },
      directorate: { kind: 'readonly' as CellKind, label: 'ดูข้อมูลอย่างเดียว' },
    },
    {
      icon: ClipboardCheck,
      iconColor: 'text-on-status-approved',
      title: 'Applicants (คิวผู้สมัคร · Sheets)',
      subtitle: 'ตรวจสอบใบสมัคร อนุมัติ และกำหนดยศเริ่มต้น',
      command: { kind: 'full' as CellKind, label: 'ดู + อนุมัติ/ไม่อนุมัติ + ยศเริ่มต้น' },
      operations: { kind: 'partial' as CellKind, label: 'อนุมัติ/ไม่อนุมัติเท่านั้น (ล็อกยศ)' },
      directorate: { kind: 'readonly' as CellKind, label: 'ดูข้อมูลอย่างเดียว' },
    },
    {
      icon: Users,
      iconColor: 'text-on-status-pending',
      title: 'Members Database (ฐานข้อมูลสมาชิก)',
      subtitle: 'ค้นหา ดูรายชื่อ แก้ไข ปรับขั้น และลบสมาชิก',
      command: { kind: 'full' as CellKind, label: 'ดู + ปรับขั้น/แก้ไข + ลบสมาชิก' },
      operations: { kind: 'readonly' as CellKind, label: 'ดูข้อมูลเท่านั้น (ล็อกแก้ไข/ลบ)' },
      directorate: { kind: 'readonly' as CellKind, label: 'ดูข้อมูลเท่านั้น (ล็อกแก้ไข/ลบ)' },
    },
    {
      icon: History,
      iconColor: 'text-accent-cyan',
      title: 'History Log (ประวัติการดำเนินการ)',
      subtitle: 'บันทึกการอนุมัติ ปรับขั้น และผู้ทำรายการ',
      command: { kind: 'full' as CellKind, label: 'ดูประวัติทั้งหมด' },
      operations: { kind: 'full' as CellKind, label: 'ดูประวัติทั้งหมด' },
      directorate: { kind: 'readonly' as CellKind, label: 'ดูประวัติอย่างเดียว' },
    },
    {
      icon: Settings,
      iconColor: 'text-on-status-rejected',
      title: 'Settings (ตั้งค่าระบบ · Command Only)',
      subtitle: 'อนุมัติบัญชี Google จัดการสิทธิ์ และตั้งค่าแท็ก',
      command: { kind: 'full' as CellKind, label: 'จัดการระบบ & อนุมัติบัญชี' },
      operations: { kind: 'locked' as CellKind, label: 'ถูกล็อก (ไม่มีสิทธิ์เข้าถึง)' },
      directorate: { kind: 'locked' as CellKind, label: 'ถูกล็อก (ไม่มีสิทธิ์เข้าถึง)' },
    },
    {
      icon: UserCircle,
      iconColor: 'text-accent-cyan',
      title: 'Profile Settings (ตั้งค่าโปรไฟล์ส่วนตัว)',
      subtitle: 'เปลี่ยนรูปโปรไฟล์ ชื่อที่แสดง และการแจ้งเตือน',
      command: { kind: 'full' as CellKind, label: 'แก้ไขโปรไฟล์ตนเอง' },
      operations: { kind: 'full' as CellKind, label: 'แก้ไขโปรไฟล์ตนเอง' },
      directorate: { kind: 'full' as CellKind, label: 'แก้ไขโปรไฟล์ตนเอง' },
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Command-Only UI View Preview Switcher */}
      {actualRole === 'command' && (
        <section className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-on-surface">
              ทดสอบมุมมองตามระดับสิทธิ์ (UI Preview)
            </p>
            <p className="text-xs text-on-surface-variant">
              สลับมุมมองหน้าจอชั่วคราวเพื่อตรวจสอบการแสดงผลของแต่ละระดับ (สิทธิ์จริงใน Firestore ยังคงเป็น Command)
            </p>
          </div>
          <div className="glass-pill rounded-full p-1 inline-flex gap-1">
            {(['command', 'operations', 'directorate'] as ActiveRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => onChangePreviewRole(role === actualRole ? null : role)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  effectiveRole === role
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {role === 'command'
                  ? 'Command'
                  : role === 'operations'
                  ? 'Operations'
                  : 'Directorate'}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 3 Role Tier Overview Cards */}
      <section aria-label="สรุประดับสิทธิ์ 3 ระดับ" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="glass-panel rounded-2xl p-5 border border-accent-cyan/40 cyan-glow flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
              Tier 1 · Full Access
            </span>
            <ShieldCheck className="w-5 h-5 text-accent-cyan" />
          </div>
          <h2 className="text-lg font-semibold text-on-surface">ระดับสั่งการ (Command)</h2>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            ทำได้ทุกอย่าง: อนุมัติ/ไม่อนุมัติ ปรับขั้น/ลดยศ แก้ไข-ลบสมาชิก อนุมัติบัญชี Google
            และตั้งค่าระบบ
          </p>
        </article>

        <article className="glass-panel rounded-2xl p-5 border border-on-status-progress/30 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-status-progress-bg text-on-status-progress text-xs font-semibold">
              Tier 2 · Operational
            </span>
            <UserCog className="w-5 h-5 text-on-status-progress" />
          </div>
          <h2 className="text-lg font-semibold text-on-surface">ระดับปฏิบัติการ (Operations)</h2>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            อนุมัติ/ไม่อนุมัติผู้สมัครจาก Google Sheets เท่านั้น ไม่สามารถปรับขั้น ลบสมาชิก
            หรือเข้าตั้งค่าระบบได้
          </p>
        </article>

        <article className="glass-panel rounded-2xl p-5 border border-on-status-cancelled/30 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-status-cancelled-bg text-on-status-cancelled text-xs font-semibold">
              Tier 3 · Read-Only
            </span>
            <Eye className="w-5 h-5 text-on-status-cancelled" />
          </div>
          <h2 className="text-lg font-semibold text-on-surface">ระดับอำนวยการ (Directorate)</h2>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            ดูข้อมูลได้อย่างเดียวในหน้า Dashboard คิวผู้สมัคร ฐานข้อมูลสมาชิก และประวัติ
            (ปุ่มดำเนินการถูกล็อก)
          </p>
        </article>
      </section>

      {/* Comprehensive Permissions Matrix Table */}
      <section className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-outline-variant/40">
          <h2 className="text-lg font-semibold text-on-surface">
            ตารางเปรียบเทียบสิทธิ์ตามหน้าจอ (Screen Permissions Matrix)
          </h2>
          <p className="text-xs text-on-surface-variant mt-0.5">
            แสดงสิทธิ์การเข้าถึง ดูข้อมูล แก้ไข และจัดการระบบแยกตามระดับผู้บริหาร
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="border-b border-outline-variant/40">
              <tr>
                <th
                  scope="col"
                  className="px-4 py-3 min-w-[240px] text-xs font-medium text-on-surface-variant"
                >
                  หน้าจอ / โมดูล (System Screen)
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-accent-cyan">
                  ระดับสั่งการ (Command)
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-status-progress">
                  ระดับปฏิบัติการ (Operations)
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-status-cancelled">
                  ระดับอำนวยการ (Directorate)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {rows.map((row) => {
                const Icon = row.icon;
                return (
                  <tr key={row.title} className="hover:bg-surface-container/70 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 shrink-0 ${row.iconColor}`} />
                        <div>
                          <p className="text-sm font-medium text-on-surface">{row.title}</p>
                          <p className="text-xs text-on-surface-variant">{row.subtitle}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <CellBadge kind={row.command.kind} label={row.command.label} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <CellBadge kind={row.operations.kind} label={row.operations.label} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <CellBadge kind={row.directorate.kind} label={row.directorate.label} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Legend Footer */}
        <div className="px-6 py-3 border-t border-outline-variant/40 flex flex-wrap items-center gap-5">
          <span className="text-xs font-medium text-on-surface-variant">สัญลักษณ์สิทธิ์:</span>
          <span className="inline-flex items-center gap-1.5 text-xs text-on-status-approved">
            <CheckCircle2 className="w-3.5 h-3.5" /> จัดการ / ดำเนินการได้เต็มรูปแบบ
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-on-status-progress">
            <CheckCircle2 className="w-3.5 h-3.5" /> ดำเนินการเฉพาะส่วนที่กำหนด
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-on-status-cancelled">
            <Eye className="w-3.5 h-3.5" /> ดูข้อมูลอย่างเดียว
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-on-status-rejected">
            <Lock className="w-3.5 h-3.5" /> ถูกล็อก / จำกัดสิทธิ์
          </span>
        </div>
      </section>
    </div>
  );
}
