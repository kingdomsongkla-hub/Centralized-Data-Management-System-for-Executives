import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Lock, Plus, RefreshCw, X, XCircle } from 'lucide-react';
import { ApplicantStatusBadge } from './StatusBadge';
import { DiscordLinkCard } from './DiscordLinkCard';
import {
  isPendingApplicantStatus,
  type ActiveRole,
  type ApplicantRecord,
  type ApplicantStatus,
  type SystemConfigRecord,
} from '../types/portal';

interface ApplicantsScreenProps {
  applicants: ApplicantRecord[];
  config: Pick<SystemConfigRecord, 'agencies' | 'ranks' | 'affiliations' | 'statuses'>;
  effectiveRole: ActiveRole;
  loading: boolean;
  selectedApplicant: ApplicantRecord | null;
  onSelectApplicant: (applicant: ApplicantRecord | null) => void;
  onDecideApplicant: (
    applicant: ApplicantRecord,
    decision: 'ผ่าน' | 'ไม่ผ่าน',
    options: { initialRank: string; initialAffiliation: string; decisionNote: string }
  ) => Promise<void>;
  onCreateApplicant: (payload: {
    robloxName: string;
    discordName: string;
    robloxProfileUrl: string;
    agency: string;
    equipment: string;
    initialRank: string;
    initialAffiliation: string;
  }) => Promise<void>;
  onSyncFromSheets?: () => Promise<void>;
  syncingSheets?: boolean;
}

export function ApplicantsScreen({
  applicants,
  config,
  effectiveRole,
  loading,
  selectedApplicant,
  onSelectApplicant,
  onDecideApplicant,
  onCreateApplicant,
  onSyncFromSheets,
  syncingSheets = false,
}: ApplicantsScreenProps) {
  const [tab, setTab] = useState<'pending' | 'all'>('pending');
  const [search, setSearch] = useState('');
  const [agencyFilter, setAgencyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [initialRank, setInitialRank] = useState('');
  const [initialAffiliation, setInitialAffiliation] = useState('');
  const [decisionNote, setDecisionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [hiddenPendingIds, setHiddenPendingIds] = useState<Set<string>>(() => new Set());

  // Add Applicant Modal (Command Only)
  const [addOpen, setAddOpen] = useState(false);
  const [newRoblox, setNewRoblox] = useState('');
  const [newDiscord, setNewDiscord] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newAgency, setNewAgency] = useState(config.agencies[0] || 'Royal Thai Navy');
  const [newEquip, setNewEquip] = useState('PC / Microphone');
  const [newRank, setNewRank] = useState(config.ranks[0] || 'พลทหารเรือ');
  const [newAff, setNewAff] = useState(config.affiliations[0] || 'กองเรือยุทธการ');

  const pendingCount = useMemo(
    () =>
      applicants.filter(
        (item) => !hiddenPendingIds.has(item.id) && isPendingApplicantStatus(item.status)
      ).length,
    [applicants, hiddenPendingIds]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applicants
      .filter((item) => {
        if (tab === 'pending') {
          if (hiddenPendingIds.has(item.id)) return false;
          if (!isPendingApplicantStatus(item.status)) return false;
        }
        if (agencyFilter !== 'all' && item.agency !== agencyFilter) return false;
        if (statusFilter !== 'all') {
          const effectiveStatus = (item.status || '').trim() || 'รอตรวจสอบ';
          if (effectiveStatus !== statusFilter && item.status !== statusFilter) return false;
        }
        if (
          q &&
          !item.robloxName.toLowerCase().includes(q) &&
          !item.discordName.toLowerCase().includes(q) &&
          !item.applicantCode.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortOrder === 'newest'
          ? b.timestampLabel.localeCompare(a.timestampLabel)
          : a.timestampLabel.localeCompare(b.timestampLabel)
      );
  }, [applicants, tab, agencyFilter, statusFilter, search, sortOrder, hiddenPendingIds]);

  useEffect(() => {
    if (!selectedApplicant) return;
    setInitialRank(selectedApplicant.initialRank || config.ranks[0] || 'พลทหารเรือ');
    setInitialAffiliation(
      selectedApplicant.initialAffiliation || config.affiliations[0] || 'กองเรือยุทธการ'
    );
    setDecisionNote(selectedApplicant.decisionNote || '');
  }, [selectedApplicant, config.ranks, config.affiliations]);

  const openModal = (item: ApplicantRecord) => {
    onSelectApplicant(item);
  };

  const handleDecision = async (decision: 'ผ่าน' | 'ไม่ผ่าน') => {
    if (!selectedApplicant) return;
    const decidedId = selectedApplicant.id;
    setSubmitting(true);
    try {
      await onDecideApplicant(selectedApplicant, decision, {
        initialRank,
        initialAffiliation,
        decisionNote,
      });
      setHiddenPendingIds((prev) => {
        const next = new Set(prev);
        next.add(decidedId);
        return next;
      });
      onSelectApplicant(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!newRoblox.trim() || !newDiscord.trim()) return;
    setSubmitting(true);
    try {
      await onCreateApplicant({
        robloxName: newRoblox.trim(),
        discordName: newDiscord.trim(),
        robloxProfileUrl: newUrl.trim(),
        agency: newAgency,
        equipment: newEquip.trim(),
        initialRank: newRank,
        initialAffiliation: newAff,
      });
      setNewRoblox('');
      setNewDiscord('');
      setNewUrl('');
      setAddOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const canDecide =
    selectedApplicant &&
    effectiveRole !== 'directorate' &&
    (effectiveRole === 'command' || isPendingApplicantStatus(selectedApplicant.status));

  const statusDropdownOptions =
    tab === 'pending'
      ? ['รอตรวจสอบ', 'กำลังดำเนินการ']
      : config.statuses;

  return (
    <div className="flex flex-col gap-4">
      {/* Top Row: Segmented Glass Tabs + Command Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="glass-pill rounded-full p-1 inline-flex gap-1">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pending'}
            onClick={() => {
              setTab('pending');
              if (statusFilter !== 'all' && !isPendingApplicantStatus(statusFilter)) {
                setStatusFilter('all');
              }
            }}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap inline-flex items-center gap-2 ${
              tab === 'pending'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span>คิวรอตรวจสอบ</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                tab === 'pending'
                  ? 'bg-on-primary/20 text-on-primary'
                  : 'bg-status-pending-bg text-on-status-pending'
              }`}
            >
              {pendingCount}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'all'}
            onClick={() => setTab('all')}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'all'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            ประวัติทั้งหมด
          </button>
        </div>

        {effectiveRole === 'command' && (
          <div className="flex flex-wrap items-center gap-2">
            {onSyncFromSheets && (
              <button
                type="button"
                disabled={syncingSheets}
                onClick={() => void onSyncFromSheets()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl glass-pill hover:bg-primary-container/50 text-on-surface text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${syncingSheets ? 'animate-spin' : ''}`} />
                <span>{syncingSheets ? 'กำลังซิงก์...' : 'ซิงก์จาก Google Sheets'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มใบสมัคร</span>
            </button>
          </div>
        )}
      </div>

      {/* Glass Filter Bar */}
      <section className="glass-panel rounded-2xl p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">
              ค้นหา (Roblox / Discord / ID)
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="APP-2026-0184..."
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
            <span className="text-xs font-medium text-on-surface-variant">Status</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
            >
              <option className="bg-surface text-on-surface" value="all">
                {tab === 'pending' ? 'ทุกสถานะรอตรวจ' : 'ทุกสถานะ'}
              </option>
              {statusDropdownOptions.map((st) => (
                <option key={st} className="bg-surface text-on-surface" value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">Sort by date</span>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
            >
              <option className="bg-surface text-on-surface" value="newest">
                ใหม่สุดก่อน (Newest)
              </option>
              <option className="bg-surface text-on-surface" value="oldest">
                เก่าสุดก่อน (Oldest)
              </option>
            </select>
          </label>
        </div>
      </section>

      {/* Translucent Data Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="border-b border-outline-variant/40">
              <tr>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  Timestamp
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  ApplicantID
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
                    ไม่พบรายการใบสมัครตามเงื่อนไขที่เลือก
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-container/70 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                        {item.timestampLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-xs text-accent-cyan tabular-nums">
                        {item.applicantCode}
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
                      <ApplicantStatusBadge status={item.status as ApplicantStatus} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => openModal(item)}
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
      </div>

      {/* Frosted-Glass Detail Modal */}
      {selectedApplicant && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="applicant-modal-title"
          className="fixed inset-0 z-50 bg-canvas-slate/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="glass-panel-lg rounded-[20px] max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <header className="px-6 py-4 border-b border-outline-variant/40 flex items-center justify-between gap-3">
              <div>
                <h2 id="applicant-modal-title" className="text-lg font-semibold text-on-surface">
                  รายละเอียดผู้สมัคร — {selectedApplicant.applicantCode}
                </h2>
                <p className="text-xs text-on-surface-variant">ข้อมูลจาก Google Sheets</p>
              </div>
              <button
                type="button"
                aria-label="ปิดหน้าต่าง"
                onClick={() => onSelectApplicant(null)}
                className="w-9 h-9 rounded-xl glass-pill text-on-surface flex items-center justify-center hover:bg-primary-container/50"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="p-6 flex flex-col gap-5 flex-1 min-h-0 overflow-y-auto">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <dt className="text-xs text-on-surface-variant">Name in Roblox</dt>
                  <dd className="text-base text-on-surface font-medium mt-0.5">
                    {selectedApplicant.robloxName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-on-surface-variant">Name in Discord</dt>
                  <dd className="text-base text-on-surface mt-0.5">
                    {selectedApplicant.discordName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-on-surface-variant">Agency</dt>
                  <dd className="text-sm text-on-surface mt-0.5">{selectedApplicant.agency}</dd>
                </div>
                <div>
                  <dt className="text-xs text-on-surface-variant">Gaming equipment</dt>
                  <dd className="text-sm text-on-surface mt-0.5">
                    {selectedApplicant.equipment || 'PC / Microphone'}
                  </dd>
                </div>
              </dl>

              <DiscordLinkCard
                entityKey={`applicant:${selectedApplicant.id}`}
                displayName={selectedApplicant.robloxName}
                discordName={selectedApplicant.discordName}
                agency={selectedApplicant.agency}
                readOnly={effectiveRole === 'directorate'}
              />

              {effectiveRole === 'command' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-outline-variant/40">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-on-surface">
                      ยศเริ่มต้น (Command Only)
                    </span>
                    <select
                      value={initialRank}
                      onChange={(e) => setInitialRank(e.target.value)}
                      className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
                    >
                      {config.ranks.map((rk) => (
                        <option key={rk} className="bg-surface text-on-surface" value={rk}>
                          {rk}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-on-surface">
                      สังกัด (Command Only)
                    </span>
                    <select
                      value={initialAffiliation}
                      onChange={(e) => setInitialAffiliation(e.target.value)}
                      className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
                    >
                      {config.affiliations.map((aff) => (
                        <option key={aff} className="bg-surface text-on-surface" value={aff}>
                          {aff}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5 sm:col-span-2">
                    <span className="text-xs font-medium text-on-surface-variant">
                      หมายเหตุการพิจารณา (Decision Note)
                    </span>
                    <input
                      type="text"
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      placeholder="ระบุหมายเหตุ (ถ้ามี)..."
                      maxLength={300}
                      className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/70"
                    />
                  </label>
                </div>
              ) : (
                <div className="flex flex-col gap-3 pt-4 border-t border-outline-variant/40">
                  <div className="p-3 rounded-xl glass-pill text-on-surface-variant text-xs flex items-center gap-2">
                    <Lock className="w-4 h-4 text-accent-cyan shrink-0" />
                    <span>การกำหนดยศและสังกัดสงวนสิทธิ์เฉพาะระดับสั่งการ (Command)</span>
                  </div>
                  {effectiveRole === 'operations' && (
                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-on-surface-variant">
                        หมายเหตุการพิจารณา
                      </span>
                      <input
                        type="text"
                        value={decisionNote}
                        onChange={(e) => setDecisionNote(e.target.value)}
                        placeholder="ระบุเหตุผลหรือหมายเหตุ..."
                        maxLength={300}
                        className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/70"
                      />
                    </label>
                  )}
                </div>
              )}
            </div>

            {canDecide && (
              <footer className="px-6 py-4 border-t border-outline-variant/40 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision('ไม่ผ่าน')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-error hover:bg-red-700 text-on-error rounded-xl text-sm font-medium transition-colors disabled:opacity-60"
                >
                  <XCircle className="w-4 h-4" />
                  <span>ไม่อนุมัติ</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision('ผ่าน')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-success hover:bg-emerald-800 text-on-success rounded-xl text-sm font-medium transition-colors disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>อนุมัติ</span>
                </button>
              </footer>
            )}
          </div>
        </div>
      )}

      {/* Add Applicant Modal (Command Only) */}
      {addOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-canvas-slate/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleCreate}
            className="glass-panel-lg rounded-[20px] max-w-lg w-full overflow-hidden"
          >
            <header className="px-6 py-4 border-b border-outline-variant/40 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-on-surface">เพิ่มใบสมัครใหม่</h2>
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
                  placeholder="Somchai_RTN"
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
                  placeholder="somchai#1234"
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
                <span className="text-xs text-on-surface-variant">อุปกรณ์ที่ใช้งาน</span>
                <input
                  maxLength={120}
                  value={newEquip}
                  onChange={(e) => setNewEquip(e.target.value)}
                  className="glass-input px-3 py-2 rounded-xl text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">ยศเริ่มต้น</span>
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
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">สังกัด</span>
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
                disabled={submitting}
                className="px-4 py-2 bg-primary hover:bg-primary-hover rounded-xl text-sm font-medium text-on-primary disabled:opacity-60"
              >
                บันทึกใบสมัคร
              </button>
            </footer>
          </form>
        </div>
      )}
    </div>
  );
}
