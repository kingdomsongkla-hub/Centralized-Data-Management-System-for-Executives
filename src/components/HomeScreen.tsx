import {
  ArrowRight,
  ClipboardCheck,
  FileText,
  History,
  LayoutDashboard,
  Lock,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserCircle,
  Users,
} from 'lucide-react';
import {
  ROLE_LABELS,
  type ActiveRole,
  type ExecUser,
  type ScreenId,
} from '../types/portal';

interface HomeScreenProps {
  profile: ExecUser;
  effectiveRole: ActiveRole;
  pendingApplicantsCount: number;
  totalMembersCount: number;
  historyCount: number;
  pendingGoogleCount: number;
  onNavigate: (screen: ScreenId) => void;
  onLockNow: () => void;
}

const EMBLEM_SRC =
  '/assets/aistudio/_____________________________________________________instagram_post_4a3d324c.png';

export function HomeScreen({
  profile,
  effectiveRole,
  pendingApplicantsCount,
  totalMembersCount,
  historyCount,
  pendingGoogleCount,
  onNavigate,
  onLockNow,
}: HomeScreenProps) {
  const isCommand = effectiveRole === 'command';

  const coreModules: Array<{
    id: ScreenId;
    title: string;
    description: string;
    badge: string;
    badgeClass: string;
    cta: string;
    icon: typeof LayoutDashboard;
  }> = [
    {
      id: 'dashboard',
      title: 'ภาพรวมผู้บริหาร',
      description: 'สรุปสถิติผู้สมัคร กำลังพลแยกหน่วยงาน และคิวรออนุมัติล่าสุด',
      badge: 'Sheets + Firebase',
      badgeClass: 'bg-status-progress-bg text-on-status-progress',
      cta: 'เปิดภาพรวม',
      icon: LayoutDashboard,
    },
    {
      id: 'applicants',
      title: 'คิวผู้สมัคร',
      description: 'ตรวจสอบรายชื่อผู้สมัครที่รอการพิจารณา และซิงก์ข้อมูลจาก Google Sheets',
      badge: pendingApplicantsCount > 0 ? `รอตรวจ ${pendingApplicantsCount}` : 'Google Sheets',
      badgeClass:
        pendingApplicantsCount > 0
          ? 'bg-status-pending-bg text-on-status-pending'
          : 'bg-status-approved-bg text-on-status-approved',
      cta: 'เปิดคิวผู้สมัคร',
      icon: ClipboardCheck,
    },
    {
      id: 'members',
      title: 'ฐานข้อมูลสมาชิก',
      description: 'ค้นหา ดูรายละเอียด ปรับชั้นยศ และจัดการคะแนนกำลังพลประจำการ',
      badge: `${totalMembersCount} นาย`,
      badgeClass: 'bg-status-approved-bg text-on-status-approved',
      cta: 'เปิดฐานข้อมูล',
      icon: Users,
    },
    {
      id: 'history',
      title: 'ประวัติการดำเนินการ',
      description: 'ติดตามบันทึกการอนุมัติ เลื่อนยศ ปรับคะแนน และการตั้งค่าระบบทั้งหมด',
      badge: `${historyCount} รายการ`,
      badgeClass: 'bg-status-cancelled-bg text-on-status-cancelled',
      cta: 'ดูประวัติย้อนหลัง',
      icon: History,
    },
    {
      id: 'official-report',
      title: 'ส่วนเอกสารราชการ',
      description: 'สร้างรายงานกำลังพล เสนอเลื่อนยศ ปลดยศ มอบอำนาจ และร้องทุกข์ ฟอนต์สารบรรณ',
      badge: 'Sarabun',
      badgeClass: 'bg-primary-container text-on-primary-container',
      cta: 'สร้างเอกสารราชการ',
      icon: FileText,
    },
  ];

  const accessModules: Array<{
    id: ScreenId;
    title: string;
    description: string;
    badge: string;
    badgeClass: string;
    cta: string;
    icon: typeof ShieldCheck;
    commandOnly?: boolean;
  }> = [
    {
      id: 'access-matrix',
      title: 'ตารางสิทธิ์การใช้งาน',
      description: 'ดูภาพรวมสิทธิ์การเข้าถึงหน้าจอและฟังก์ชันของทั้ง 3 ระดับ',
      badge: '3 Tiers',
      badgeClass: 'bg-status-progress-bg text-on-status-progress',
      cta: 'เปิดตารางสิทธิ์',
      icon: ShieldCheck,
    },
    {
      id: 'profile',
      title: 'ตั้งค่าโปรไฟล์ส่วนตัว',
      description: 'เปลี่ยนรูปโปรไฟล์ ข้อมูลบัญชี Roblox / Discord และการแจ้งเตือน',
      badge: 'Personal',
      badgeClass: 'bg-status-approved-bg text-on-status-approved',
      cta: 'แก้ไขโปรไฟล์',
      icon: UserCircle,
    },
    {
      id: 'settings',
      title: 'ตั้งค่าระบบ',
      description: 'อนุมัติบัญชี Google จัดการยศ สังกัด และเชื่อมต่อ Google Sheets',
      badge:
        isCommand && pendingGoogleCount > 0
          ? `รออนุมัติ ${pendingGoogleCount}`
          : 'Command Only',
      badgeClass:
        isCommand && pendingGoogleCount > 0
          ? 'bg-status-pending-bg text-on-status-pending'
          : 'bg-primary-container text-on-primary-container',
      cta: 'เปิดตั้งค่าระบบ',
      icon: Settings,
      commandOnly: true,
    },
    ...(isCommand
      ? [
          {
            id: 'role-permissions' as ScreenId,
            title: 'กำหนดสิทธิ์แต่ละระดับ',
            description: 'เปิด-ปิดสิทธิ์การดู แก้ไข อนุมัติ และลบข้อมูลรายฟังก์ชัน',
            badge: 'Command Only',
            badgeClass: 'bg-primary-container text-on-primary-container',
            cta: 'กำหนดสิทธิ์',
            icon: SlidersHorizontal,
            commandOnly: true,
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Executive Welcome Hero */}
      <section className="glass-panel-lg rounded-[20px] p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary-container border border-accent-cyan/30 overflow-hidden shrink-0 btn-glow">
            <img
              src={EMBLEM_SRC}
              alt="ตราสัญลักษณ์ระบบทะเบียนราษฎร์"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex flex-col gap-1.5">
            <span className="inline-flex w-fit items-center gap-1.5 px-3 py-0.5 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
              ศูนย์รวมเมนูผู้บริหาร · Executive Hub
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-on-surface leading-tight">
              ยินดีต้อนรับ, {profile.displayName}
            </h2>
            <p className="text-sm text-on-surface-variant">
              ระบบทะเบียนราษฎร์และบริหารกำลังพล (RTN &amp; RTP) · สิทธิ์ปัจจุบัน:{' '}
              <span className="font-semibold text-primary">{ROLE_LABELS[effectiveRole]}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="glass-pill rounded-2xl px-4 py-3 text-center">
            <p className="font-mono text-xl font-semibold text-on-status-pending tabular-nums">
              {pendingApplicantsCount}
            </p>
            <p className="text-[11px] text-on-surface-variant mt-0.5 whitespace-nowrap">
              รอตรวจสอบ
            </p>
          </div>
          <div className="glass-pill rounded-2xl px-4 py-3 text-center">
            <p className="font-mono text-xl font-semibold text-primary tabular-nums">
              {totalMembersCount}
            </p>
            <p className="text-[11px] text-on-surface-variant mt-0.5 whitespace-nowrap">
              สมาชิกทั้งหมด
            </p>
          </div>
          <button
            type="button"
            onClick={onLockNow}
            className="glass-pill rounded-2xl px-4 py-3 flex flex-col items-center justify-center gap-1 hover:bg-primary-container/60 text-on-surface transition-colors"
          >
            <Lock className="w-4 h-4 text-primary" />
            <span className="text-[11px] font-medium whitespace-nowrap">พักหน้าจอ</span>
          </button>
        </div>
      </section>

      {/* Core Operations Section */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="text-base sm:text-lg font-semibold text-on-surface">
            ระบบงานหลัก (Core Operations)
          </h2>
          <span className="text-xs text-on-surface-variant">
            {coreModules.length} โมดูล
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {coreModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="glass-card glass-card-interactive rounded-[20px] p-5 flex flex-col justify-between gap-4 text-left h-full"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-2xl bg-primary-container border border-accent-cyan/25 text-primary flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${mod.badgeClass}`}
                    >
                      {mod.badge}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-base font-semibold text-on-surface">{mod.title}</h3>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {mod.description}
                    </p>
                  </div>
                </div>
                <div className="pt-3 border-t border-outline-variant/60 flex items-center justify-between text-primary text-xs font-semibold">
                  <span>{mod.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Access & Settings Section */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="text-base sm:text-lg font-semibold text-on-surface">
            การจัดการสิทธิ์และตั้งค่า (Access &amp; Settings)
          </h2>
          <span className="text-xs text-on-surface-variant">
            {accessModules.length} โมดูล
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {accessModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="glass-card glass-card-interactive rounded-[20px] p-5 flex flex-col justify-between gap-4 text-left h-full"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-2xl bg-primary-container border border-accent-cyan/25 text-primary flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${mod.badgeClass}`}
                    >
                      {mod.badge}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-base font-semibold text-on-surface">{mod.title}</h3>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {mod.description}
                    </p>
                  </div>
                </div>
                <div className="pt-3 border-t border-outline-variant/60 flex items-center justify-between text-primary text-xs font-semibold">
                  <span>{mod.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
