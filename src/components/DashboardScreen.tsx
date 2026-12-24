import {
  BadgeCheck,
  Clock3,
  Database,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { ApplicantStatusBadge } from './StatusBadge';
import {
  isPendingApplicantStatus,
  normalizeApplicantStatus,
  type ActiveRole,
  type ApplicantRecord,
  type MemberRecord,
} from '../types/portal';

interface DashboardScreenProps {
  applicants: ApplicantRecord[];
  members: MemberRecord[];
  effectiveRole: ActiveRole;
  loading: boolean;
  onViewAllApplicants: () => void;
  onInspectApplicant: (applicant: ApplicantRecord) => void;
  onSeedStarterData: () => Promise<void>;
  seeding: boolean;
}

export function DashboardScreen({
  applicants,
  members,
  effectiveRole,
  loading,
  onViewAllApplicants,
  onInspectApplicant,
  onSeedStarterData,
  seeding,
}: DashboardScreenProps) {
  const totalApplicants = applicants.length;
  const pendingCount = applicants.filter((a) => isPendingApplicantStatus(a.status)).length;
  const approvedCount = applicants.filter((a) => normalizeApplicantStatus(a.status) === 'ผ่าน').length;
  const rejectedCount = applicants.filter((a) => normalizeApplicantStatus(a.status) === 'ไม่ผ่าน').length;
  const totalMembers = members.length;

  const recentApplicants = [...applicants]
    .sort((a, b) => b.timestampLabel.localeCompare(a.timestampLabel))
    .slice(0, 6);

  const isEmpty = !loading && applicants.length === 0 && members.length === 0;

  return (
    <div className="flex flex-col gap-6">
      {/* 5 Floating Glass KPI Cards */}
      <section aria-label="ตัวชี้วัดผู้บริหาร">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
          <article className="h-full glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-on-surface-variant">ผู้สมัครทั้งหมด</h2>
              <span className="w-9 h-9 rounded-xl bg-primary/30 text-accent-cyan inline-flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4" />
              </span>
            </header>
            <div>
              <p className="text-3xl lg:text-[36px] font-bold leading-tight text-on-surface tabular-nums">
                {loading ? '—' : totalApplicants.toLocaleString()}
              </p>
              <p className="text-xs text-on-surface-variant mt-1">Google Sheets</p>
            </div>
          </article>

          <article className="h-full glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-on-surface-variant">รอตรวจสอบ</h2>
              <span className="w-9 h-9 rounded-xl bg-status-pending-bg text-on-status-pending inline-flex items-center justify-center shrink-0">
                <Clock3 className="w-4 h-4" />
              </span>
            </header>
            <div>
              <p className="text-3xl lg:text-[36px] font-bold leading-tight text-on-surface tabular-nums">
                {loading ? '—' : pendingCount.toLocaleString()}
              </p>
              <p className="text-xs text-on-surface-variant mt-1">Pending Queue</p>
            </div>
          </article>

          <article className="h-full glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-on-surface-variant">ผ่านการคัดเลือก</h2>
              <span className="w-9 h-9 rounded-xl bg-status-approved-bg text-on-status-approved inline-flex items-center justify-center shrink-0">
                <BadgeCheck className="w-4 h-4" />
              </span>
            </header>
            <div>
              <p className="text-3xl lg:text-[36px] font-bold leading-tight text-on-surface tabular-nums">
                {loading ? '—' : approvedCount.toLocaleString()}
              </p>
              <p className="text-xs text-on-surface-variant mt-1">Approved</p>
            </div>
          </article>

          <article className="h-full glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-on-surface-variant">ไม่ผ่านการคัดเลือก</h2>
              <span className="w-9 h-9 rounded-xl bg-status-rejected-bg text-on-status-rejected inline-flex items-center justify-center shrink-0">
                <XCircle className="w-4 h-4" />
              </span>
            </header>
            <div>
              <p className="text-3xl lg:text-[36px] font-bold leading-tight text-on-surface tabular-nums">
                {loading ? '—' : rejectedCount.toLocaleString()}
              </p>
              <p className="text-xs text-on-surface-variant mt-1">Rejected</p>
            </div>
          </article>

          <article className="h-full glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-on-surface-variant">สมาชิกทั้งหมด</h2>
              <span className="w-9 h-9 rounded-xl bg-status-progress-bg text-on-status-progress inline-flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </span>
            </header>
            <div>
              <p className="text-3xl lg:text-[36px] font-bold leading-tight text-on-surface tabular-nums">
                {loading ? '—' : totalMembers.toLocaleString()}
              </p>
              <p className="text-xs text-on-status-pending mt-1">Firebase Database</p>
            </div>
          </article>
        </div>
      </section>

      {/* Starter Data CTA when Firestore is brand new */}
      {isEmpty && effectiveRole === 'command' && (
        <section className="glass-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-primary/30 text-accent-cyan flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-on-surface">
                ยังไม่มีข้อมูลในฐานข้อมูล Firestore
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                นำเข้าชุดข้อมูลตัวอย่างเริ่มต้น (ผู้สมัคร สมาชิก บัญชีผู้บริหาร และค่าตั้งต้น) ได้ในคลิกเดียว
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={onSeedStarterData}
            className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-sm font-medium transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {seeding ? 'กำลังนำเข้า...' : 'นำเข้าข้อมูลเริ่มต้น'}
          </button>
        </section>
      )}

      {/* Recent Applicants Glass Table */}
      <section className="glass-panel rounded-2xl overflow-hidden">
        <header className="px-6 py-4 border-b border-outline-variant/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-on-surface">
              ผู้สมัครล่าสุด (Recent Applicants)
            </h2>
            <span className="px-3 py-0.5 rounded-full bg-status-approved-bg text-on-status-approved text-xs font-semibold">
              Google Sheets
            </span>
          </div>
          <button
            type="button"
            onClick={onViewAllApplicants}
            className="text-sm font-medium text-accent-cyan hover:underline whitespace-nowrap"
          >
            ดูคิวทั้งหมด
          </button>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="border-b border-outline-variant/40">
              <tr>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  Timestamp
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  Name in Roblox
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  Name in Discord
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  Agency
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  Status
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-xs font-medium text-on-surface-variant text-right"
                >
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {loading ? (
                Array.from({ length: 3 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={6} className="px-4 py-4">
                      <div className="h-5 rounded bg-surface-container animate-pulse w-full" />
                    </td>
                  </tr>
                ))
              ) : recentApplicants.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-sm text-on-surface-variant"
                  >
                    ยังไม่มีรายการผู้สมัครล่าสุดในระบบ
                  </td>
                </tr>
              ) : (
                recentApplicants.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-container/70 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                        {item.timestampLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm font-medium text-on-surface">{item.robloxName}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-on-surface-variant">{item.discordName}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-on-surface">{item.agency}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <ApplicantStatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => onInspectApplicant(item)}
                        className="px-3 py-1.5 glass-pill hover:bg-primary text-on-surface rounded-xl text-xs font-medium transition-colors"
                      >
                        ดูรายละเอียด
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
