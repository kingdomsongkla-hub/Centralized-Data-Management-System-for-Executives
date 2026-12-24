import { useMemo, useState } from 'react';
import { HistoryActionBadge } from './StatusBadge';
import type { HistoryAction, HistoryLogRecord } from '../types/portal';

interface HistoryLogScreenProps {
  logs: HistoryLogRecord[];
  loading: boolean;
}

const ACTION_OPTIONS: HistoryAction[] = [
  'อนุมัติผู้สมัคร',
  'ปรับขั้น / เลื่อนยศ',
  'อัปเดตคะแนน',
  'แก้ไขข้อมูลสมาชิก',
  'ไม่อนุมัติ',
  'ลบสมาชิก',
  'อนุมัติบัญชี Google',
  'ปฏิเสธบัญชี Google',
  'อัปเดตการตั้งค่า',
];

export function HistoryLogScreen({ logs, loading }: HistoryLogScreenProps) {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [rangeFilter, setRangeFilter] = useState<'all' | '7d' | '30d'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const nowMs = Date.now();
    return logs.filter((log) => {
      if (actionFilter !== 'all' && log.action !== actionFilter) return false;
      if (
        q &&
        !log.robloxName.toLowerCase().includes(q) &&
        !log.performedBy.toLowerCase().includes(q) &&
        !log.detail.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (rangeFilter !== 'all' && log.createdAt && typeof log.createdAt === 'object' && 'seconds' in log.createdAt) {
        const tsMs = (log.createdAt as { seconds: number }).seconds * 1000;
        const limitDays = rangeFilter === '7d' ? 7 : 30;
        if (nowMs - tsMs > limitDays * 86400_000) return false;
      }
      return true;
    });
  }, [logs, search, actionFilter, rangeFilter]);

  return (
    <div className="flex flex-col gap-4">
      {/* Glass Filter Bar */}
      <section className="glass-panel rounded-2xl p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">
              ค้นหา (Roblox / ผู้ดำเนินการ)
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="พิมพ์ชื่อผู้ใช้หรือผู้ดำเนินการ..."
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/70"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">ประเภทการดำเนินการ</span>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
            >
              <option className="bg-surface text-on-surface" value="all">
                ทั้งหมด
              </option>
              {ACTION_OPTIONS.map((act) => (
                <option key={act} className="bg-surface text-on-surface" value={act}>
                  {act}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">ช่วงเวลา</span>
            <select
              value={rangeFilter}
              onChange={(e) => setRangeFilter(e.target.value as 'all' | '7d' | '30d')}
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
            >
              <option className="bg-surface text-on-surface" value="all">
                ล่าสุดก่อน
              </option>
              <option className="bg-surface text-on-surface" value="7d">
                7 วันที่ผ่านมา
              </option>
              <option className="bg-surface text-on-surface" value="30d">
                30 วันที่ผ่านมา
              </option>
            </select>
          </label>
        </div>
      </section>

      {/* Audit Log Frosted Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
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
                  Action
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  Detail
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-on-surface-variant">
                  Performed By
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {loading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={5} className="px-4 py-4">
                      <div className="h-5 rounded bg-surface-container animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-10 text-center text-sm text-on-surface-variant"
                  >
                    ไม่พบประวัติการดำเนินการตามเงื่อนไขที่เลือก
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-container/70 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                        {log.timestampLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm font-medium text-on-surface">{log.robloxName}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <HistoryActionBadge action={log.action} />
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-on-surface">{log.detail}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          log.performedByRole === 'command'
                            ? 'text-accent-cyan'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {log.performedBy}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
