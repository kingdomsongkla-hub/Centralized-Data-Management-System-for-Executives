import { useEffect, useState, type FormEvent } from 'react';
import {
  Award,
  Plus,
  Save,
  Server,
  Trash2,
  X,
} from 'lucide-react';

export interface DiscordGuildConfig {
  id: string;
  name: string;
  shortCode: string;
  guildId: string;
  agency: string;
  active: boolean;
}

export interface RankRoleMapping {
  id: string;
  order: number;
  rankName: string;
  agency: string;
  roleId: string;
}

const GUILDS_STORAGE_KEY = 'rtn_rtp_discord_guilds_v1';
const RANKS_STORAGE_KEY = 'rtn_rtp_rank_role_mappings_v1';

function loadGuilds(agencies: string[]): DiscordGuildConfig[] {
  try {
    const raw = window.localStorage.getItem(GUILDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed as DiscordGuildConfig[];
    }
  } catch {
    // ignore storage issues
  }
  return [
    {
      id: 'guild-rtp',
      name: 'ดิสคอร์ดตำรวจ (Royal Thai Police)',
      shortCode: 'RTP',
      guildId: '',
      agency: agencies.find((a) => a.toLowerCase().includes('police')) || 'Royal Thai Police',
      active: false,
    },
    {
      id: 'guild-rtn',
      name: 'ดิสคอร์ดทหารเรือ (Royal Thai Navy)',
      shortCode: 'RTN',
      guildId: '',
      agency: agencies.find((a) => a.toLowerCase().includes('navy')) || 'Royal Thai Navy',
      active: false,
    },
  ];
}

function loadRankMappings(ranks: string[], agencies: string[]): RankRoleMapping[] {
  try {
    const raw = window.localStorage.getItem(RANKS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed as RankRoleMapping[];
    }
  } catch {
    // ignore storage issues
  }
  const defaultNavy = agencies.find((a) => a.toLowerCase().includes('navy')) || agencies[0] || 'Royal Thai Navy';
  const defaultPolice = agencies.find((a) => a.toLowerCase().includes('police')) || agencies[0] || 'Royal Thai Police';
  return ranks.map((rk, i) => ({
    id: `rk-${i}-${rk}`,
    order: i + 1,
    rankName: rk,
    agency: rk.includes('ร.ต.') || rk.includes('ส.ต.') || rk.includes('พ.ต.') ? defaultPolice : defaultNavy,
    roleId: '',
  }));
}

interface DiscordGuildsPanelProps {
  agencies: string[];
  isCommand: boolean;
  onNotify: (msg: string) => void;
}

export function DiscordGuildsPanel({
  agencies,
  isCommand,
  onNotify,
}: DiscordGuildsPanelProps) {
  const [guilds, setGuilds] = useState<DiscordGuildConfig[]>(() => loadGuilds(agencies));
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formGuildId, setFormGuildId] = useState('');
  const [formAgency, setFormAgency] = useState(agencies[0] || 'Royal Thai Navy');

  const persistGuilds = (next: DiscordGuildConfig[]) => {
    setGuilds(next);
    try {
      window.localStorage.setItem(GUILDS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setFormName('');
    setFormCode('');
    setFormGuildId('');
    setFormAgency(agencies[0] || 'Royal Thai Navy');
    setModalOpen(true);
  };

  const openEdit = (g: DiscordGuildConfig) => {
    setEditingId(g.id);
    setFormName(g.name);
    setFormCode(g.shortCode);
    setFormGuildId(g.guildId);
    setFormAgency(g.agency);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isCommand || !formName.trim()) return;
    const shortCode =
      formCode.trim().toUpperCase().slice(0, 4) ||
      formAgency
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 3) ||
      'DC';
    if (editingId) {
      persistGuilds(
        guilds.map((g) =>
          g.id === editingId
            ? {
                ...g,
                name: formName.trim(),
                shortCode,
                guildId: formGuildId.trim(),
                agency: formAgency,
              }
            : g
        )
      );
      onNotify(`อัปเดตข้อมูลเซิร์ฟเวอร์ ${formName.trim()} เรียบร้อยแล้ว`);
    } else {
      persistGuilds([
        ...guilds,
        {
          id: `guild-${Date.now()}`,
          name: formName.trim(),
          shortCode,
          guildId: formGuildId.trim(),
          agency: formAgency,
          active: Boolean(formGuildId.trim()),
        },
      ]);
      onNotify(`เพิ่มเซิร์ฟเวอร์ Discord ${formName.trim()} เรียบร้อยแล้ว`);
    }
    setModalOpen(false);
  };

  const toggleActive = (id: string) => {
    if (!isCommand) return;
    persistGuilds(
      guilds.map((g) => (g.id === id ? { ...g, active: !g.active } : g))
    );
  };

  const removeGuild = (id: string) => {
    if (!isCommand) return;
    persistGuilds(guilds.filter((g) => g.id !== id));
    onNotify('ลบเซิร์ฟเวอร์ Discord ออกจากรายการแล้ว');
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-on-surface">
              เซิร์ฟเวอร์ Discord (Multi-Guild)
            </h2>
            <p className="text-xs text-on-surface-variant">
              เชื่อมต่อเซิร์ฟเวอร์ Discord หลายหน่วยงานเพื่อเชื่อมโยงตัวตนและจ่ายยศอัตโนมัติ
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={!isCommand}
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-semibold btn-glow transition-colors disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่ม Server Discord</span>
        </button>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="border-b border-outline-variant/50 bg-surface-container/60">
              <tr>
                <th className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  ชื่อเซิร์ฟเวอร์ (Server Name)
                </th>
                <th className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  Discord Guild ID
                </th>
                <th className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  หน่วยงานที่ผูก (Bound Agency)
                </th>
                <th className="px-4 py-3 text-xs font-medium text-on-surface-variant text-center">
                  สถานะเชื่อมต่อ
                </th>
                <th className="px-4 py-3 text-xs font-medium text-on-surface-variant text-right">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/35">
              {guilds.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-sm text-on-surface-variant">
                    ยังไม่มีรายการเซิร์ฟเวอร์ Discord กด &ldquo;เพิ่ม Server Discord&rdquo; เพื่อเริ่มต้น
                  </td>
                </tr>
              ) : (
                guilds.map((g) => (
                  <tr key={g.id} className="hover:bg-surface-container/60 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center text-xs font-bold shrink-0">
                          {g.shortCode}
                        </span>
                        <span className="text-sm font-medium text-on-surface">{g.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-xs text-primary">
                        {g.guildId || 'ยังไม่ได้ระบุ Guild ID'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-full glass-pill text-xs font-medium text-on-surface">
                        {g.agency}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={g.active}
                        disabled={!isCommand}
                        onClick={() => toggleActive(g.id)}
                        className="inline-flex items-center gap-2 disabled:opacity-50"
                      >
                        <span
                          className={`relative inline-flex h-5 w-9 items-center rounded-full border transition-colors ${
                            g.active ? 'bg-primary border-primary' : 'bg-outline/70 border-outline'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                              g.active ? 'translate-x-4' : 'translate-x-0.5'
                            }`}
                          />
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            g.active ? 'text-on-status-approved' : 'text-on-surface-variant'
                          }`}
                        >
                          {g.active ? 'Active' : 'Inactive'}
                        </span>
                      </button>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!isCommand}
                          onClick={() => openEdit(g)}
                          className="px-3 py-1.5 glass-pill hover:bg-primary hover:text-on-primary text-on-surface rounded-xl text-xs font-medium transition-colors"
                        >
                          แก้ไข
                        </button>
                        <button
                          type="button"
                          disabled={!isCommand}
                          onClick={() => removeGuild(g.id)}
                          className="px-3 py-1.5 bg-status-rejected-bg hover:bg-error text-on-status-rejected hover:text-on-error rounded-xl text-xs font-medium transition-colors"
                        >
                          ลบ
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-canvas-slate/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSubmit}
            className="glass-panel-lg rounded-[20px] max-w-md w-full overflow-hidden"
          >
            <header className="px-6 py-4 border-b border-outline-variant/50 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-on-surface">
                {editingId ? 'แก้ไขเซิร์ฟเวอร์ Discord' : 'เพิ่มเซิร์ฟเวอร์ Discord'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-xl glass-pill flex items-center justify-center text-on-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </header>
            <div className="p-6 flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">ชื่อเซิร์ฟเวอร์</span>
                <input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="เช่น ดิสคอร์ดทหารเรือ (RTN)"
                  className="glass-input px-3 py-2 rounded-xl text-sm"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-xs text-on-surface-variant">Discord Guild ID</span>
                  <input
                    value={formGuildId}
                    onChange={(e) => setFormGuildId(e.target.value)}
                    placeholder="เช่น 1198204819204819204"
                    className="glass-input px-3 py-2 rounded-xl font-mono text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-on-surface-variant">ตัวย่อ</span>
                  <input
                    maxLength={4}
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="RTN"
                    className="glass-input px-3 py-2 rounded-xl font-mono text-sm uppercase"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">หน่วยงานที่ผูก</span>
                <select
                  value={formAgency}
                  onChange={(e) => setFormAgency(e.target.value)}
                  className="glass-input px-3 py-2 rounded-xl text-sm"
                >
                  {agencies.map((ag) => (
                    <option key={ag} value={ag}>
                      {ag}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <footer className="px-6 py-4 border-t border-outline-variant/50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 glass-pill rounded-xl text-xs font-medium text-on-surface"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary rounded-xl text-xs font-semibold"
              >
                บันทึก
              </button>
            </footer>
          </form>
        </div>
      )}
    </section>
  );
}

interface RanksMappingPanelProps {
  ranks: string[];
  agencies: string[];
  isCommand: boolean;
  onNotify: (msg: string) => void;
}

export function RanksMappingPanel({
  ranks,
  agencies,
  isCommand,
  onNotify,
}: RanksMappingPanelProps) {
  const [rows, setRows] = useState<RankRoleMapping[]>(() => loadRankMappings(ranks, agencies));
  const [agencyFilter, setAgencyFilter] = useState<string>('ALL');

  useEffect(() => {
    setRows((prev) => {
      if (prev.length > 0) return prev;
      return loadRankMappings(ranks, agencies);
    });
  }, [ranks, agencies]);

  const persistRows = (next: RankRoleMapping[]) => {
    setRows(next);
    try {
      window.localStorage.setItem(RANKS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const updateRow = (id: string, patch: Partial<RankRoleMapping>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const saveRow = (row: RankRoleMapping) => {
    if (!isCommand) return;
    persistRows(rows);
    onNotify(`บันทึกการผูกยศ "${row.rankName || 'ไม่ระบุชื่อ'}" เรียบร้อยแล้ว`);
  };

  const addRow = () => {
    if (!isCommand) return;
    const nextAgency = agencyFilter === 'ALL' ? agencies[0] || 'Royal Thai Navy' : agencyFilter;
    const nextRows: RankRoleMapping[] = [
      ...rows,
      {
        id: `rk-${Date.now()}`,
        order: rows.length + 1,
        rankName: '',
        agency: nextAgency,
        roleId: '',
      },
    ];
    persistRows(nextRows);
  };

  const deleteRow = (id: string) => {
    if (!isCommand) return;
    persistRows(rows.filter((r) => r.id !== id));
    onNotify('ลบรายการยศออกจากตารางผูก Role ID แล้ว');
  };

  const visibleRows = rows.filter((r) => agencyFilter === 'ALL' || r.agency === agencyFilter);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-on-surface">
              จัดการยศและ Discord Role ID (Ranks Mapping)
            </h2>
            <p className="text-xs text-on-surface-variant">
              ผูกชื่อชั้นยศเข้ากับ Discord Role ID ของแต่ละหน่วยงานเพื่อให้บอทปรับยศได้ตรงกัน
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={!isCommand}
          onClick={addRow}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-semibold btn-glow transition-colors disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มยศ</span>
        </button>
      </div>

      {/* Agency Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 px-1">
        <button
          type="button"
          onClick={() => setAgencyFilter('ALL')}
          className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
            agencyFilter === 'ALL'
              ? 'bg-primary text-on-primary'
              : 'glass-pill text-on-surface-variant hover:text-on-surface'
          }`}
        >
          ทุกหน่วยงาน
        </button>
        {agencies.map((ag) => (
          <button
            key={ag}
            type="button"
            onClick={() => setAgencyFilter(ag)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
              agencyFilter === ag
                ? 'bg-primary text-on-primary'
                : 'glass-pill text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {ag}
          </button>
        ))}
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="border-b border-outline-variant/50 bg-surface-container/60">
              <tr>
                <th className="px-4 py-3 text-xs font-medium text-on-surface-variant">ลำดับ</th>
                <th className="px-4 py-3 text-xs font-medium text-on-surface-variant">ชื่อชั้นยศ</th>
                <th className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  หน่วยงาน / เซิร์ฟเวอร์
                </th>
                <th className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  Discord Role ID
                </th>
                <th className="px-4 py-3 text-xs font-medium text-on-surface-variant">สถานะ</th>
                <th className="px-4 py-3 text-xs font-medium text-on-surface-variant text-right">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/35">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-sm text-on-surface-variant">
                    ไม่พบรายการยศในหน่วยงานที่เลือก
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const ready = /^\d{15,22}$/.test(row.roleId.trim());
                  return (
                    <tr key={row.id} className="hover:bg-surface-container/60 transition-colors">
                      <td className="px-4 py-2.5">
                        <input
                          type="number"
                          min={1}
                          disabled={!isCommand}
                          value={row.order}
                          onChange={(e) => updateRow(row.id, { order: Number(e.target.value) || 1 })}
                          className="glass-input w-16 px-2 py-1.5 rounded-lg font-mono text-xs text-center"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="text"
                          disabled={!isCommand}
                          value={row.rankName}
                          placeholder="ระบุชื่อยศ..."
                          onChange={(e) => updateRow(row.id, { rankName: e.target.value })}
                          className="glass-input w-36 px-3 py-1.5 rounded-lg text-sm"
                        />
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <select
                          disabled={!isCommand}
                          value={row.agency}
                          onChange={(e) => updateRow(row.id, { agency: e.target.value })}
                          className="glass-input px-2.5 py-1.5 rounded-lg text-xs"
                        >
                          {agencies.map((ag) => (
                            <option key={ag} value={ag}>
                              {ag}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="text"
                          disabled={!isCommand}
                          value={row.roleId}
                          onChange={(e) => updateRow(row.id, { roleId: e.target.value })}
                          placeholder="กรอก Discord Role ID..."
                          className="glass-input w-52 px-3 py-1.5 rounded-lg font-mono text-xs"
                        />
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            ready
                              ? 'bg-status-approved-bg text-on-status-approved'
                              : 'bg-status-pending-bg text-on-status-pending'
                          }`}
                        >
                          {ready ? 'พร้อมใช้งาน' : 'รอระบุ Role ID'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!isCommand}
                            onClick={() => saveRow(row)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-medium"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>บันทึก</span>
                          </button>
                          <button
                            type="button"
                            disabled={!isCommand}
                            onClick={() => deleteRow(row.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-status-rejected-bg hover:bg-error text-on-status-rejected hover:text-on-error text-xs font-medium transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>ลบ</span>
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
      </div>
    </section>
  );
}
