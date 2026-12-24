import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  ExternalLink,
  Lock,
  Save,
  Trash2,
} from 'lucide-react';
import { MemberStatusBadge } from './StatusBadge';
import { DiscordLinkCard } from './DiscordLinkCard';
import {
  getInitials,
  type ActiveRole,
  type MemberRecord,
  type MemberStatus,
  type SystemConfigRecord,
} from '../types/portal';

interface MemberDetailScreenProps {
  member: MemberRecord;
  config: Pick<SystemConfigRecord, 'agencies' | 'ranks' | 'affiliations'>;
  effectiveRole: ActiveRole;
  onSave: (
    member: MemberRecord,
    updates: {
      robloxName: string;
      discordName: string;
      robloxProfileUrl: string;
      equipment: string;
      agency: string;
      affiliation: string;
      rank: string;
      score: number;
      status: MemberStatus;
    }
  ) => Promise<void>;
  onDelete: (member: MemberRecord) => Promise<void>;
}

export function MemberDetailScreen({
  member,
  config,
  effectiveRole,
  onSave,
  onDelete,
}: MemberDetailScreenProps) {
  const isCommand = effectiveRole === 'command';

  const [robloxName, setRobloxName] = useState(member.robloxName);
  const [discordName, setDiscordName] = useState(member.discordName);
  const [robloxProfileUrl, setRobloxProfileUrl] = useState(member.robloxProfileUrl || '');
  const [equipment, setEquipment] = useState(member.equipment || 'PC / Microphone');
  const [agency, setAgency] = useState(member.agency);
  const [affiliation, setAffiliation] = useState(member.affiliation);
  const [rank, setRank] = useState(member.rank);
  const [score, setScore] = useState(member.score);
  const [status, setStatus] = useState<MemberStatus>(member.status);

  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setRobloxName(member.robloxName);
    setDiscordName(member.discordName);
    setRobloxProfileUrl(member.robloxProfileUrl || '');
    setEquipment(member.equipment || 'PC / Microphone');
    setAgency(member.agency);
    setAffiliation(member.affiliation);
    setRank(member.rank);
    setScore(member.score);
    setStatus(member.status);
    setSavedNotice(false);
  }, [member]);

  const handleSave = async () => {
    if (!isCommand) return;
    setSaving(true);
    try {
      await onSave(member, {
        robloxName: robloxName.trim() || member.robloxName,
        discordName: discordName.trim() || member.discordName,
        robloxProfileUrl: robloxProfileUrl.trim(),
        equipment,
        agency,
        affiliation,
        rank,
        score: Number.isFinite(score) ? Math.max(0, Math.min(100000, score)) : member.score,
        status,
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setSaving(true);
    try {
      await onDelete(member);
      setDeleteOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const validUrl = /^https?:\/\//i.test(robloxProfileUrl);

  return (
    <div className="flex flex-col gap-4">
      {/* Frosted Lock Banner for Non-Command Roles */}
      {!isCommand && (
        <div className="glass-panel rounded-2xl p-4 border border-on-status-pending/40 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-status-pending-bg text-on-status-pending flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-base font-semibold text-on-surface">
              โหมดดูข้อมูลเท่านั้น (Read-Only Profile)
            </p>
            <p className="text-sm text-on-surface-variant">
              การปรับขั้น/ลดยศ แก้ไขคะแนน หรือลบสมาชิก อนุญาตเฉพาะผู้บริหาร{' '}
              <span className="text-on-status-pending font-medium">ระดับสั่งการ (Command)</span>{' '}
              เท่านั้น
            </p>
          </div>
        </div>
      )}

      {savedNotice && (
        <div className="glass-panel rounded-2xl p-3 border border-on-status-approved/40 bg-status-approved-bg/70 text-on-status-approved text-sm">
          บันทึกการแก้ไขและอัปเดตประวัติการดำเนินการเรียบร้อยแล้ว
        </div>
      )}

      {/* Two-Column Glass Profile & Promote/Edit Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Profile Summary */}
        <section className="lg:col-span-5 glass-panel rounded-2xl p-6 flex flex-col gap-5">
          <div className="flex items-center gap-4 pb-5 border-b border-outline-variant/40">
            <div className="w-14 h-14 rounded-full bg-primary/80 border border-accent-cyan/40 text-on-primary flex items-center justify-center text-lg font-semibold shrink-0">
              {getInitials(member.robloxName)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold text-on-surface truncate">
                  {member.robloxName}
                </h2>
                <MemberStatusBadge status={member.status} />
              </div>
              <p className="text-sm text-on-surface-variant mt-1">
                Discord: {member.discordName}
              </p>
            </div>
          </div>

          <dl className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3 py-1.5 border-b border-outline-variant/25">
              <dt className="text-xs font-medium text-on-surface-variant">Firebase ID</dt>
              <dd className="font-mono text-xs text-accent-cyan">{member.memberCode}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-1.5 border-b border-outline-variant/25">
              <dt className="text-xs font-medium text-on-surface-variant">Roblox Profile</dt>
              <dd>
                {validUrl ? (
                  <a
                    href={robloxProfileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent-cyan hover:underline"
                  >
                    เปิดโปรไฟล์ Roblox <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-on-surface-variant">ไม่ได้ระบุลิงก์</span>
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-1.5 border-b border-outline-variant/25">
              <dt className="text-xs font-medium text-on-surface-variant">อุปกรณ์ที่ใช้งาน</dt>
              <dd className="text-sm text-on-surface">{member.equipment || 'PC / Microphone'}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-1.5 border-b border-outline-variant/25">
              <dt className="text-xs font-medium text-on-surface-variant">หน่วยงาน (Agency)</dt>
              <dd className="text-sm text-on-surface">{member.agency}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-1.5 border-b border-outline-variant/25">
              <dt className="text-xs font-medium text-on-surface-variant">ยศปัจจุบัน / สังกัด</dt>
              <dd className="text-sm text-on-surface">
                {member.rank} · {member.affiliation}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-1.5">
              <dt className="text-xs font-medium text-on-surface-variant">คะแนนปฏิบัติหน้าที่</dt>
              <dd className="font-mono text-xs text-accent-cyan tabular-nums">
                {member.score.toLocaleString()} pts
              </dd>
            </div>
          </dl>

          <DiscordLinkCard
            entityKey={`member:${member.id}`}
            displayName={member.robloxName}
            discordName={member.discordName}
            agency={member.agency}
            readOnly={!isCommand}
            compact
          />
        </section>

        {/* Right Column: Promote/Demote & Edit Form */}
        <section className="lg:col-span-7 glass-panel rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-outline-variant/40">
              <div>
                <h2 className="text-lg font-semibold text-on-surface">
                  จัดการข้อมูลและปรับขั้น / เลื่อนยศ
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  ข้อมูลจะถูกบันทึกลงฐานข้อมูล Firebase และบันทึกลง History Log อัตโนมัติ
                </p>
              </div>
              <Award className="w-5 h-5 text-accent-cyan shrink-0" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">Name in Roblox</span>
                <input
                  type="text"
                  disabled={!isCommand}
                  value={robloxName}
                  onChange={(e) => setRobloxName(e.target.value)}
                  className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface disabled:opacity-60"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">Name in Discord</span>
                <input
                  type="text"
                  disabled={!isCommand}
                  value={discordName}
                  onChange={(e) => setDiscordName(e.target.value)}
                  className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface disabled:opacity-60"
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs font-medium text-on-surface-variant">
                  Roblox Profile URL
                </span>
                <input
                  type="url"
                  disabled={!isCommand}
                  value={robloxProfileUrl}
                  onChange={(e) => setRobloxProfileUrl(e.target.value)}
                  className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface disabled:opacity-60"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">
                  อุปกรณ์ (Gaming Equipment)
                </span>
                <select
                  disabled={!isCommand}
                  value={equipment}
                  onChange={(e) => setEquipment(e.target.value)}
                  className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface disabled:opacity-60"
                >
                  <option className="bg-surface text-on-surface" value="PC / Microphone">
                    PC / Microphone
                  </option>
                  <option className="bg-surface text-on-surface" value="PC Only">
                    PC Only
                  </option>
                  <option className="bg-surface text-on-surface" value="Mobile / Tablet">
                    Mobile / Tablet
                  </option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">
                  หน่วยงาน (Agency)
                </span>
                <select
                  disabled={!isCommand}
                  value={agency}
                  onChange={(e) => setAgency(e.target.value)}
                  className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface disabled:opacity-60"
                >
                  {config.agencies.map((ag) => (
                    <option key={ag} className="bg-surface text-on-surface" value={ag}>
                      {ag}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">
                  สังกัด (Affiliation)
                </span>
                <select
                  disabled={!isCommand}
                  value={affiliation}
                  onChange={(e) => setAffiliation(e.target.value)}
                  className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface disabled:opacity-60"
                >
                  {config.affiliations.map((aff) => (
                    <option key={aff} className="bg-surface text-on-surface" value={aff}>
                      {aff}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">
                  ยศ (Rank · Promote/Demote)
                </span>
                <select
                  disabled={!isCommand}
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                  className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface disabled:opacity-60"
                >
                  {config.ranks.map((rk) => (
                    <option key={rk} className="bg-surface text-on-surface" value={rk}>
                      {rk}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">
                  คะแนนปฏิบัติหน้าที่ (Score)
                </span>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  disabled={!isCommand}
                  value={score}
                  onChange={(e) => setScore(Number(e.target.value))}
                  className="glass-input w-full px-3 py-2 rounded-xl font-mono text-sm text-accent-cyan disabled:opacity-60"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">สถานะสมาชิก</span>
                <select
                  disabled={!isCommand}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as MemberStatus)}
                  className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface disabled:opacity-60"
                >
                  <option className="bg-surface text-on-surface" value="สมาชิกประจำการ">
                    สมาชิกประจำการ
                  </option>
                  <option className="bg-surface text-on-surface" value="พักการปฏิบัติหน้าที่">
                    พักการปฏิบัติหน้าที่
                  </option>
                  <option className="bg-surface text-on-surface" value="ปลดประจำการ">
                    ปลดประจำการ
                  </option>
                </select>
              </label>
            </div>
          </div>

          {isCommand && (
            <div className="pt-5 border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-status-rejected-bg hover:bg-error text-on-status-rejected hover:text-on-error text-sm font-medium transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>ลบสมาชิก</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-sm font-medium transition-colors disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข / ปรับขั้น'}</span>
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-canvas-slate/40 backdrop-blur-sm"
        >
          <div className="glass-panel-lg rounded-[20px] max-w-md w-full p-6 flex flex-col gap-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-status-rejected-bg text-on-status-rejected flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-on-surface">ยืนยันการลบสมาชิก</h3>
                <p className="text-sm text-on-surface-variant mt-1">
                  ต้องการลบข้อมูล{' '}
                  <span className="text-on-surface font-medium">{member.robloxName}</span>{' '}
                  ออกจากฐานข้อมูล Firebase หรือไม่? การกระทำนี้จะถูกบันทึกใน History Log
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="px-4 py-2 rounded-xl glass-pill hover:bg-primary-container/50 text-on-surface text-xs font-medium"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-error hover:bg-status-rejected-bg text-on-error text-xs font-medium disabled:opacity-60"
              >
                ยืนยันลบสมาชิก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
