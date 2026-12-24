import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileSignature,
  Medal,
  Printer,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import {
  ROLE_SHORT_TH,
  type ActiveRole,
  type ExecUser,
  type MemberRecord,
} from '../types/portal';

type DocType = 'members' | 'promotion' | 'demotion' | 'authorization' | 'complaint';

interface OfficialReportScreenProps {
  members: MemberRecord[];
  agencies: string[];
  profile: ExecUser;
  effectiveRole: ActiveRole;
}

const EMBLEM_SRC =
  '/assets/aistudio/_____________________________________________________instagram_post_4a3d324c.png';

const THAI_DIGITS = ['๐', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙'];

function toThaiDigits(val: string | number): string {
  return String(val).replace(/\d/g, (d) => THAI_DIGITS[Number(d)] ?? d);
}

function getTodayThaiDate(): string {
  const now = new Date();
  const months = [
    'มกราคม',
    'กุมภาพันธ์',
    'มีนาคม',
    'เมษายน',
    'พฤษภาคม',
    'มิถุนายน',
    'กรกฎาคม',
    'สิงหาคม',
    'กันยายน',
    'ตุลาคม',
    'พฤศจิกายน',
    'ธันวาคม',
  ];
  const day = toThaiDigits(now.getDate());
  const month = months[now.getMonth()];
  const year = toThaiDigits(now.getFullYear() + 543);
  return `${day} ${month} ${year}`;
}

export function OfficialReportScreen({
  members,
  agencies,
  profile,
  effectiveRole,
}: OfficialReportScreenProps) {
  const [docType, setDocType] = useState<DocType>('members');
  const [agencyFilter, setAgencyFilter] = useState<string>('ALL');
  const [refNumber, setRefNumber] = useState<string>(
    `ทบ. ๐๔๐๑/ว ${toThaiDigits(Math.floor(1000 + (new Date().getMonth() + 1) * 37))}`
  );
  const [docDate, setDocDate] = useState<string>(() => getTodayThaiDate());
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [customTarget, setCustomTarget] = useState<string>('');
  const [extraReason, setExtraReason] = useState<string>('');
  const [copiedToast, setCopiedToast] = useState(false);

  const filteredMembers = useMemo(() => {
    return members.filter((m) =>
      agencyFilter === 'ALL' ? true : m.agency === agencyFilter
    );
  }, [members, agencyFilter]);

  const activeTargetMember = useMemo(() => {
    if (selectedMemberId) {
      return members.find((m) => m.id === selectedMemberId) || null;
    }
    return filteredMembers[0] || members[0] || null;
  }, [selectedMemberId, members, filteredMembers]);

  const targetDisplay =
    customTarget.trim() ||
    (activeTargetMember
      ? `${activeTargetMember.rank} ${activeTargetMember.robloxName}`
      : 'ยังไม่ได้ระบุชื่อกำลังพล');

  const targetAgencyDisplay =
    agencyFilter === 'ALL'
      ? activeTargetMember?.agency || 'Royal Thai Navy & Royal Thai Police'
      : agencyFilter;

  const agencyOptions = useMemo(() => {
    const set = new Set<string>(agencies);
    members.forEach((m) => {
      if (m.agency) set.add(m.agency);
    });
    return Array.from(set);
  }, [agencies, members]);

  const docTabs: Array<{ id: DocType; label: string; icon: typeof Users }> = [
    { id: 'members', label: 'ส่งออกรายงานฐานข้อมูล', icon: Users },
    { id: 'promotion', label: 'เอกสารเสนอเลื่อนยศ', icon: Medal },
    { id: 'demotion', label: 'เอกสารปลดยศ', icon: UserMinus },
    { id: 'authorization', label: 'เอกสารมอบอำนาจ', icon: FileSignature },
    { id: 'complaint', label: 'เอกสารร้องทุกข์', icon: AlertTriangle },
  ];

  const docTemplate = useMemo(() => {
    const countTh = toThaiDigits(filteredMembers.length);
    const reasonText =
      extraReason.trim() || 'คะแนนปฏิบัติหน้าที่ดีเด่น และผ่านการประเมินวินัยครบถ้วน';

    switch (docType) {
      case 'promotion':
        return {
          header: 'บันทึกข้อความ',
          subject: `ขอเสนอพิจารณาเลื่อนยศกำลังพล (${targetDisplay})`,
          to: 'ผู้บัญชาการและคณะกรรมการอำนวยการระบบทะเบียนราษฎร์',
          intro: `ตามที่ระบบทะเบียนราษฎร์ได้ตรวจสอบประวัติและผลการปฏิบัติหน้าที่ของกำลังพล ณ วันที่ ${docDate} พบว่า ${targetDisplay} สังกัด ${targetAgencyDisplay} มีคุณสมบัติครบถ้วนตามหลักเกณฑ์การเลื่อนยศ จึงขอเสนอชื่อเพื่อพิจารณาปรับขั้นยศในระบบต่อไป`,
          closing:
            'จึงเรียนมาเพื่อโปรดพิจารณาอนุมัติการเลื่อนยศ และปรับปรุงข้อมูลในฐานข้อมูลสมาชิกต่อไป',
          details: [
            { label: 'ผู้ได้รับการเสนอชื่อ', value: targetDisplay },
            { label: 'หน่วยงาน / สังกัด', value: targetAgencyDisplay },
            {
              label: 'ยศปัจจุบัน',
              value: activeTargetMember
                ? `${activeTargetMember.rank} (${activeTargetMember.affiliation})`
                : 'ระบุตามคำสั่งอนุมัติ',
            },
            { label: 'เหตุผลประกอบการพิจารณา', value: reasonText },
          ],
        };
      case 'demotion':
        return {
          header: 'บันทึกข้อความ',
          subject: `คำสั่งเสนอปลดยศ / พ้นจากตำแหน่ง (${targetDisplay})`,
          to: 'ผู้บัญชาการและคณะกรรมการวินัยระบบทะเบียนราษฎร์',
          intro: `ตามรายงานการตรวจสอบวินัยและประวัติการปฏิบัติหน้าที่ ณ วันที่ ${docDate} พบว่า ${targetDisplay} สังกัด ${targetAgencyDisplay} มีเหตุอันควรดำเนินการปรับลดขั้นยศหรือปลดออกจากตำแหน่ง เพื่อรักษามาตรฐานและความเป็นระเบียบเรียบร้อยของระบบ`,
          closing: `จึงเรียนมาเพื่อโปรดพิจารณาลงนามอนุมัติคำสั่งปลดยศ และบันทึกประวัติในระบบตั้งแต่วันที่ ${docDate} เป็นต้นไป`,
          details: [
            { label: 'ผู้ถูกดำเนินการ', value: targetDisplay },
            { label: 'หน่วยงาน / สังกัด', value: targetAgencyDisplay },
            {
              label: 'การดำเนินการ',
              value: extraReason.trim() || 'ปลดยศและระงับสิทธิ์การเข้าถึงระดับปฏิบัติการ',
            },
            { label: 'วันที่มีผลบังคับใช้', value: docDate },
          ],
        };
      case 'authorization':
        return {
          header: 'หนังสือมอบอำนาจ',
          subject: 'การมอบอำนาจบริหารจัดการข้อมูลระบบทะเบียนราษฎร์',
          to: 'เจ้าหน้าที่ผู้รับมอบอำนาจและหน่วยงานที่เกี่ยวข้อง',
          intro: `โดยหนังสือฉบับนี้ ข้าพเจ้า ${profile.displayName} (${ROLE_SHORT_TH[effectiveRole]}) ขอมอบอำนาจให้ ${targetDisplay} สังกัด ${targetAgencyDisplay} เป็นผู้มีอำนาจดำเนินการตรวจสอบ อนุมัติข้อมูลเบื้องต้น และประสานงานราชการแทน ตั้งแต่วันที่ ${docDate} เป็นต้นไป`,
          closing:
            'ทั้งนี้ การดำเนินการใดๆ ภายใต้ขอบเขตอำนาจที่มอบให้นี้ ให้ถือเสมือนดำเนินการโดยผู้มอบอำนาจทุกประการ',
          details: [
            {
              label: 'ผู้มอบอำนาจ',
              value: `${profile.displayName} (${ROLE_SHORT_TH[effectiveRole]})`,
            },
            { label: 'ผู้รับมอบอำนาจ', value: targetDisplay },
            {
              label: 'ขอบเขตอำนาจหน้าที่',
              value:
                extraReason.trim() ||
                `ตรวจสอบคิวผู้สมัครและออกรายงานทะเบียน (${targetAgencyDisplay})`,
            },
            { label: 'วันที่เริ่มมีผล', value: docDate },
          ],
        };
      case 'complaint':
        return {
          header: 'บันทึกข้อความ',
          subject: `เรื่องร้องทุกข์และขอให้ตรวจสอบข้อเท็จจริง (${targetDisplay})`,
          to: 'คณะกรรมการตรวจสอบวินัยและผู้บัญชาการระบบทะเบียนราษฎร์',
          intro: `ด้วยปรากฏเหตุร้องทุกข์เกี่ยวกับการปฏิบัติหน้าที่และการใช้งานข้อมูลในระบบทะเบียนราษฎร์ ณ วันที่ ${docDate} โดยมีผู้เกี่ยวข้องคือ ${targetDisplay} สังกัด ${targetAgencyDisplay} จึงขอรายงานข้อเท็จจริงเบื้องต้นเพื่อดำเนินการสอบสวนตามระเบียบ`,
          closing: 'จึงเรียนมาเพื่อโปรดพิจารณาสั่งการให้คณะกรรมการตรวจสอบข้อเท็จจริงโดยเร่งด่วนต่อไป',
          details: [
            { label: 'ผู้เกี่ยวข้อง / ผู้ถูกร้องเรียน', value: targetDisplay },
            { label: 'หน่วยงานที่รับผิดชอบ', value: targetAgencyDisplay },
            {
              label: 'ประเภทเรื่องร้องทุกข์',
              value:
                extraReason.trim() || 'การปฏิบัติหน้าที่ / ความถูกต้องของข้อมูลทะเบียน',
            },
            { label: 'วันที่รับเรื่อง', value: docDate },
          ],
        };
      default:
        return {
          header: 'บันทึกข้อความ',
          subject: `รายงานทะเบียนประวัติกำลังพลประจำการ ประจำวันที่ ${docDate}`,
          to: 'ผู้บัญชาการและคณะกรรมการอำนวยการระบบทะเบียนราษฎร์',
          intro: `ตามที่ระบบทะเบียนราษฎร์ได้ดำเนินการบันทึกและตรวจสอบสถานะกำลังพลในฐานข้อมูลกลาง ณ วันที่ ${docDate} นั้น ขอรายงานสรุปรายชื่อกำลังพลที่อยู่ในฐานข้อมูล${
            agencyFilter === 'ALL' ? '' : ` สังกัด ${agencyFilter}`
          } จำนวน ${countTh} รายการ ดังรายละเอียดปรากฏในตารางแนบท้ายนี้`,
          closing:
            'จึงเรียนมาเพื่อโปรดทราบและพิจารณาอนุมัติใช้เป็นข้อมูลอ้างอิงในระบบทะเบียนราษฎร์ต่อไป',
          details: null,
        };
    }
  }, [
    docType,
    filteredMembers.length,
    targetDisplay,
    targetAgencyDisplay,
    activeTargetMember,
    docDate,
    agencyFilter,
    extraReason,
    profile.displayName,
    effectiveRole,
  ]);

  const handleCopy = async () => {
    const lines = [
      docTemplate.header,
      'ส่วนราชการ: สำนักงานบริหารระบบทะเบียนราษฎร์ (Civil Registration)',
      `ที่: ${refNumber} | วันที่: ${docDate}`,
      `เรื่อง: ${docTemplate.subject}`,
      '',
      `เรียน ${docTemplate.to}`,
      docTemplate.intro,
      '',
    ];

    if (docType === 'members') {
      filteredMembers.forEach((m, idx) => {
        lines.push(
          `${idx + 1}. ${m.rank} ${m.robloxName} (${m.discordName}) | ${m.agency} · ${m.affiliation} | คะแนน ${m.score} | ${m.status}`
        );
      });
      lines.push('');
    } else if (docTemplate.details) {
      docTemplate.details.forEach((d) => {
        lines.push(`- ${d.label}: ${d.value}`);
      });
      lines.push('');
    }

    lines.push(docTemplate.closing);
    lines.push('');
    lines.push(`ลงชื่อ (${profile.displayName})`);
    lines.push(`${ROLE_SHORT_TH[effectiveRole]}`);
    lines.push(`วันที่ ${docDate}`);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
    } catch {
      // ignore clipboard restrictions inside sandboxed frames
    }
    setCopiedToast(true);
    window.setTimeout(() => setCopiedToast(false), 3500);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Copied Toast */}
      {copiedToast && (
        <div className="no-print glass-panel rounded-2xl px-4 py-3 border border-success/40 bg-status-approved-bg/90 text-on-status-approved flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>คัดลอกข้อความรายงานราชการพร้อมเลขที่หนังสือและวันที่เรียบร้อยแล้ว</span>
          </div>
          <button
            type="button"
            onClick={() => setCopiedToast(false)}
            className="hover:opacity-75"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 5 Document Type Selector Tabs */}
      <section className="no-print glass-panel rounded-2xl p-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {docTabs.map((tab) => {
            const Icon = tab.icon;
            const active = docType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDocType(tab.id)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition-colors ${
                  active
                    ? 'bg-primary text-on-primary btn-glow'
                    : 'glass-pill hover:bg-primary-container/60 text-on-surface'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active
                      ? 'text-on-primary'
                      : tab.id === 'demotion' || tab.id === 'complaint'
                      ? 'text-error'
                      : 'text-primary'
                  }`}
                />
                <span className="leading-snug">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Document Controls */}
      <section className="no-print glass-panel rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface-variant">หน่วยงาน (Agency)</span>
            <select
              value={agencyFilter}
              onChange={(e) => setAgencyFilter(e.target.value)}
              className="glass-input rounded-xl px-3 py-2 text-sm"
            >
              <option value="ALL">ทุกหน่วยงาน</option>
              {agencyOptions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface-variant">
              ที่ (เลขที่หนังสือราชการ)
            </span>
            <input
              type="text"
              value={refNumber}
              onChange={(e) => setRefNumber(e.target.value)}
              className="glass-input rounded-xl px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface-variant">
              วันที่ออกเอกสาร (พ.ศ.)
            </span>
            <input
              type="text"
              value={docDate}
              onChange={(e) => setDocDate(e.target.value)}
              className="glass-input rounded-xl px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface-variant">
              ผู้เกี่ยวข้อง / เป้าหมาย
            </span>
            <select
              value={selectedMemberId}
              onChange={(e) => {
                setSelectedMemberId(e.target.value);
                setCustomTarget('');
              }}
              className="glass-input rounded-xl px-3 py-2 text-sm"
            >
              <option value="">เลือกจากรายชื่อสมาชิก...</option>
              {filteredMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.rank} {m.robloxName}
                </option>
              ))}
            </select>
          </label>
        </div>

        {docType !== 'members' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface-variant">
                ระบุชื่อเป้าหมายเอง (ถ้าไม่อยู่ในฐานข้อมูล)
              </span>
              <input
                type="text"
                value={customTarget}
                onChange={(e) => setCustomTarget(e.target.value)}
                placeholder="เช่น เรือตรี Somchai_RTN"
                className="glass-input rounded-xl px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface-variant">
                เหตุผล / รายละเอียดเพิ่มเติม
              </span>
              <input
                type="text"
                value={extraReason}
                onChange={(e) => setExtraReason(e.target.value)}
                placeholder="กรอกเหตุผลหรือขอบเขตการดำเนินการ"
                className="glass-input rounded-xl px-3 py-2 text-sm"
              />
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-outline-variant/60">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl glass-pill hover:bg-primary-container/60 text-on-surface text-xs font-semibold transition-colors"
          >
            <Printer className="w-4 h-4 text-primary" />
            <span>พิมพ์ / บันทึก PDF</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-semibold btn-glow transition-colors"
          >
            <Copy className="w-4 h-4" />
            <span>คัดลอกข้อความราชการ</span>
          </button>
        </div>
      </section>

      {/* Printable Official Document Preview (Sarabun Font) */}
      <section className="glass-panel-lg print-doc-sheet rounded-[20px] p-6 sm:p-10 md:p-12 official-doc bg-surface/95">
        <div className="max-w-4xl mx-auto flex flex-col gap-6 text-on-surface">
          {/* Official Header */}
          <div className="flex flex-col items-center text-center gap-1.5 border-b-2 border-on-surface/70 pb-5">
            <div className="w-16 h-16 rounded-xl overflow-hidden border border-outline-variant/80 mb-1 shadow-sm">
              <img
                src={EMBLEM_SRC}
                alt="ตราสัญลักษณ์ระบบทะเบียนราษฎร์"
                className="w-full h-full object-cover"
              />
            </div>
            <h2 className="text-2xl font-bold tracking-wide text-on-surface">
              {docTemplate.header}
            </h2>
            <p className="text-base font-medium text-on-surface-variant">
              ระบบทะเบียนราษฎร์ · กองบริหารจัดการข้อมูลกำลังพลและทะเบียนประวัติ
            </p>
          </div>

          {/* Official Metadata */}
          <div className="flex flex-col gap-2 text-base sm:text-lg leading-relaxed">
            <p>
              <span className="font-bold">ส่วนราชการ</span> สำนักงานบริหารระบบทะเบียนราษฎร์
              (Civil Registration)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <p>
                <span className="font-bold">ที่</span> {refNumber}
              </p>
              <p>
                <span className="font-bold">วันที่</span> {docDate}
              </p>
            </div>
            <p>
              <span className="font-bold">เรื่อง</span> {docTemplate.subject}
            </p>
            <div className="border-b border-on-surface/30 pt-1" />
            <p className="pt-2">
              <span className="font-bold">เรียน</span> {docTemplate.to}
            </p>
          </div>

          {/* Formal Intro */}
          <p className="text-base sm:text-lg leading-relaxed indent-10">
            {docTemplate.intro}
          </p>

          {/* Members Table (only for database report) */}
          {docType === 'members' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse border border-on-surface/60 text-sm sm:text-base">
                <thead>
                  <tr className="bg-surface-container text-on-surface">
                    <th className="border border-on-surface/50 px-3 py-2 font-bold text-center w-14">
                      ลำดับ
                    </th>
                    <th className="border border-on-surface/50 px-3 py-2 font-bold">
                      ยศ - ชื่อในระบบ
                    </th>
                    <th className="border border-on-surface/50 px-3 py-2 font-bold">
                      รหัส Discord
                    </th>
                    <th className="border border-on-surface/50 px-3 py-2 font-bold">
                      หน่วยงาน / สังกัด
                    </th>
                    <th className="border border-on-surface/50 px-3 py-2 font-bold text-right">
                      คะแนนปฏิบัติการ
                    </th>
                    <th className="border border-on-surface/50 px-3 py-2 font-bold text-center">
                      สถานะทะเบียน
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="border border-on-surface/40 px-4 py-6 text-center text-on-surface-variant"
                      >
                        ไม่พบข้อมูลสมาชิกในหน่วยงานที่เลือก
                      </td>
                    </tr>
                  ) : (
                    filteredMembers.map((m, idx) => (
                      <tr key={m.id}>
                        <td className="border border-on-surface/40 px-3 py-2 text-center tabular-nums">
                          {toThaiDigits(idx + 1)}
                        </td>
                        <td className="border border-on-surface/40 px-3 py-2 font-semibold">
                          {m.rank} {m.robloxName}
                        </td>
                        <td className="border border-on-surface/40 px-3 py-2">{m.discordName}</td>
                        <td className="border border-on-surface/40 px-3 py-2">
                          {m.agency} · {m.affiliation}
                        </td>
                        <td className="border border-on-surface/40 px-3 py-2 text-right tabular-nums">
                          {m.score.toLocaleString()}
                        </td>
                        <td className="border border-on-surface/40 px-3 py-2 text-center">
                          {m.status}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="border border-on-surface/50 rounded-md p-5 bg-surface-container/40">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-base">
                {docTemplate.details?.map((item) => (
                  <div key={item.label}>
                    <dt className="font-bold text-on-surface-variant text-sm">{item.label}</dt>
                    <dd className="text-on-surface font-semibold mt-0.5">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Closing */}
          <p className="text-base sm:text-lg leading-relaxed indent-10 pt-1">
            {docTemplate.closing}
          </p>

          {/* Signature Block */}
          <div className="flex justify-end pt-6">
            <div className="text-center flex flex-col items-center gap-1 min-w-[260px] text-base sm:text-lg">
              <p>ลงชื่อ.....................................................</p>
              <p className="font-bold pt-1">({profile.displayName})</p>
              <p className="text-sm sm:text-base">{ROLE_SHORT_TH[effectiveRole]}</p>
              <p className="text-sm sm:text-base text-on-surface-variant">วันที่ {docDate}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
