import { useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, Plus, X } from 'lucide-react';
import type { ActiveRole, MemberRecord, SystemConfigRecord } from '../types/portal';

interface MembersScreenProps {
  members: MemberRecord[];
  config: Pick<SystemConfigRecord, 'agencies' | 'ranks' | 'affiliations'>;
  effectiveRole: ActiveRole;
  loading: boolean;
  onOpenMember: (member: MemberRecord) => void;
  onDeleteMember: (member: MemberRecord) => Promise<void>;
  onCreateMember: (payload: {
    robloxName: string;
    discordName: string;
    robloxProfileUrl: string;
    equipment: string;
    agency: string;
    affiliation: string;
    rank: string;
    score: number;
  }) => Promise<void>;
}

export function MembersScreen({
  members,
  config,
  effectiveRole,
  loading,
  onOpenMember,
  onDeleteMember,
  onCreateMember,
}: MembersScreenProps) {
  const [search, setSearch] = useState('');
  const [agencyFilter, setAgencyFilter] = useState('all');
  const [affiliationFilter, setAffiliationFilter] = useState('all');
  const [rankFilter, setRankFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'score-desc' | 'name-asc'>('score-desc');

  const [pendingDelete, setPendingDelete] = useState<MemberRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [newRoblox, setNewRoblox] = useState('');
  const [newDiscord, setNewDiscord] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newEquip, setNewEquip] = useState('PC / Microphone');
  const [newAgency, setNewAgency] = useState(config.agencies[0] || 'Royal Thai Navy');
  const [newAff, setNewAff] = useState(config.affiliations[0] || 'กองเรือยุทธการ');
  const [newRank, setNewRank] = useState(config.ranks[0] || 'เรือตรี');
  const [newScore, setNewScore] = useState(100);

  const isCommand = effectiveRole === 'command';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => {
        if (agencyFilter !== 'all' && m.agency !== agencyFilter) return false;
        if (affiliationFilter !== 'all' && m.affiliation !== affiliationFilter) return false;
        if (rankFilter !== 'all' && m.rank !== rankFilter) return false;
        if (
          q &&
          !m.robloxName.toLowerCase().includes(q) &&
          !m.discordName.toLowerCase().includes(q) &&
          !m.memberCode.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortBy === 'score-desc'
          ? b.score - a.score
          : a.robloxName.localeCompare(b.robloxName)
      );
  }, [members, search, agencyFilter, affiliationFilter, rankFilter, sortBy]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      await onDeleteMember(pendingDelete);
      setPendingDelete(null);
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!newRoblox.trim() || !newDiscord.trim()) return;
    setBusy(true);
    try {
      await onCreateMember({
        robloxName: newRoblox.trim(),
        discordName: newDiscord.trim(),
        robloxProfileUrl: newUrl.trim(),
        equipment: newEquip.trim(),
        agency: newAgency,
        affiliation: newAff,
        rank: newRank,
        score: Number.isFinite(newScore) ? Math.max(0, Math.min(100000, newScore)) : 0,
      });
      setNewRoblox('');
      setNewDiscord('');
      setNewUrl('');
      setNewScore(100);
      setAddOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Glass Filter Bar */}
      <section className="glass-panel rounded-2xl p-4 flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">
              ค้นหา (Roblox / Discord)
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="พิมพ์ชื่อผู้ใช้..."
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/70"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">Agency</span>
            <select
              value={agencyFilter}
              onChange={(e) => setAgencyFilter(e.target.value)}
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
            >
              <option className="bg-surface text-on-surface" value="all">
                ทั้งหมด
              </option>
              {config.agencies.map((ag) => (
                <option key={ag} className="bg-surface text-on-surface" value={ag}>
                  {ag}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">Affiliation</span>
            <select
              value={affiliationFilter}
              onChange={(e) => setAffiliationFilter(e.target.value)}
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
            >
              <option className="bg-surface text-on-surface" value="all">
                ทุกสังกัด
              </option>
              {config.affiliations.map((aff) => (
                <option key={aff} className="bg-surface text-on-surface" value={aff}>
                  {aff}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">Rank</span>
            <select
              value={rankFilter}
              onChange={(e) => setRankFilter(e.target.value)}
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
            >
              <option className="bg-surface text-on-surface" value="all">
                ทุกชั้นยศ
              </option>
              {config.ranks.map((rk) => (
                <option key={rk} className="bg-surface text-on-surface" value={rk}>
                  {rk}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">Sort</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'score-desc' | 'name-asc')}
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
            >
              <option className="bg-surface text-on-surface" value="score-desc">
                Score สูง-ต่ำ
              </option>
              <option className="bg-surface text-on-surface" value="name-asc">
                Name A-Z
              </option>
            </select>
          </label>
        </div>

        {isCommand && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มสมาชิกใหม่</span>
            </button>
          </div>
        )}
      </section>

      {/* Translucent Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="border-b border-outline-variant/40">
              <tr>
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
                  Affiliation
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  Rank
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  Score
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-xs font-medium text-on-surface-variant text-right"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {loading ? (
                Array.from({ length: 3 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={7} className="px-4 py-4">
                      <div className="h-5 rounded bg-surface-container animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-10 text-center text-sm text-on-surface-variant"
                  >
                    ไม่พบข้อมูลสมาชิกตามเงื่อนไขที่เลือก
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-surface-container/70 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm font-medium text-on-surface">{m.robloxName}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-on-surface-variant">{m.discordName}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-on-surface">{m.agency}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-on-surface-variant">{m.affiliation}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-on-surface">{m.rank}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-xs text-accent-cyan tabular-nums">
                        {m.score.toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      {isCommand ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenMember(m)}
                            className="px-3 py-1.5 glass-pill hover:bg-primary text-on-surface rounded-xl text-xs font-medium transition-colors"
                          >
                            ดู / ปรับขั้น-แก้ไข
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(m)}
                            className="px-3 py-1.5 bg-status-rejected-bg hover:bg-error text-on-status-rejected hover:text-on-error rounded-xl text-xs font-medium transition-colors"
                          >
                            ลบ
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenMember(m)}
                          className="px-3 py-1.5 glass-pill hover:bg-primary-container/50 text-on-surface rounded-xl text-xs font-medium transition-colors"
                        >
                          ดูข้อมูล
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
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
                  <span className="text-on-surface font-medium">{pendingDelete.robloxName}</span>{' '}
                  ออกจากฐานข้อมูล Firebase หรือไม่? การกระทำนี้จะถูกบันทึกใน History Log
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded-xl glass-pill hover:bg-primary-container/50 text-on-surface text-xs font-medium"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={confirmDelete}
                className="px-4 py-2 rounded-xl bg-error hover:bg-status-rejected-bg text-on-error text-xs font-medium disabled:opacity-60"
              >
                ยืนยันลบสมาชิก
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Member Modal (Command Only) */}
      {addOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-canvas-slate/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleAdd}
            className="glass-panel-lg rounded-[20px] max-w-lg w-full overflow-hidden"
          >
            <header className="px-6 py-4 border-b border-outline-variant/40 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-on-surface">เพิ่มสมาชิกใหม่</h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="w-9 h-9 rounded-xl glass-pill flex items-center justify-center text-on-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </header>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Name in Roblox</span>
                <input
                  required
                  maxLength={80}
                  value={newRoblox}
                  onChange={(e) => setNewRoblox(e.target.value)}
                  className="glass-input px-3 py-2 rounded-xl text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Name in Discord</span>
                <input
                  required
                  maxLength={80}
                  value={newDiscord}
                  onChange={(e) => setNewDiscord(e.target.value)}
                  className="glass-input px-3 py-2 rounded-xl text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs text-on-surface-variant">Roblox Profile URL</span>
                <input
                  type="url"
                  maxLength={300}
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="glass-input px-3 py-2 rounded-xl text-sm text-on-surface"
                  placeholder="https://www.roblox.com/users/..."
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Agency</span>
                <select
                  value={newAgency}
                  onChange={(e) => setNewAgency(e.target.value)}
                  className="glass-input px-3 py-2 rounded-xl text-sm text-on-surface"
                >
                  {config.agencies.map((ag) => (
                    <option key={ag} className="bg-surface text-on-surface" value={ag}>
                      {ag}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">อุปกรณ์</span>
                <input
                  maxLength={120}
                  value={newEquip}
                  onChange={(e) => setNewEquip(e.target.value)}
                  className="glass-input px-3 py-2 rounded-xl text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">สังกัด (Affiliation)</span>
                <select
                  value={newAff}
                  onChange={(e) => setNewAff(e.target.value)}
                  className="glass-input px-3 py-2 rounded-xl text-sm text-on-surface"
                >
                  {config.affiliations.map((aff) => (
                    <option key={aff} className="bg-surface text-on-surface" value={aff}>
                      {aff}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">ยศ (Rank)</span>
                <select
                  value={newRank}
                  onChange={(e) => setNewRank(e.target.value)}
                  className="glass-input px-3 py-2 rounded-xl text-sm text-on-surface"
                >
                  {config.ranks.map((rk) => (
                    <option key={rk} className="bg-surface text-on-surface" value={rk}>
                      {rk}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs text-on-surface-variant">คะแนนเริ่มต้น (Score)</span>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={newScore}
                  onChange={(e) => setNewScore(Number(e.target.value))}
                  className="glass-input px-3 py-2 rounded-xl font-mono text-sm text-accent-cyan"
                />
              </label>
            </div>
            <footer className="px-6 py-4 border-t border-outline-variant/40 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="px-4 py-2 glass-pill rounded-xl text-sm text-on-surface"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 bg-primary hover:bg-primary-hover rounded-xl text-sm font-medium text-on-primary disabled:opacity-60"
              >
                บันทึกสมาชิก
              </button>
            </footer>
          </form>
        </div>
      )}
    </div>
  );
}
