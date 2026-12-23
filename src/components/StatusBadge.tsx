import type { ApplicantStatus, HistoryAction, MemberStatus } from '../types/portal';

const APPLICANT_STYLES: Record<ApplicantStatus, string> = {
  '': 'bg-status-pending-bg text-on-status-pending',
  รอตรวจสอบ: 'bg-status-pending-bg text-on-status-pending',
  กำลังดำเนินการ: 'bg-status-progress-bg text-on-status-progress',
  ผ่าน: 'bg-status-approved-bg text-on-status-approved',
  ผ่านการคัดเลือก: 'bg-status-approved-bg text-on-status-approved',
  ไม่ผ่าน: 'bg-status-rejected-bg text-on-status-rejected',
  ไม่ผ่านการคัดเลือก: 'bg-status-rejected-bg text-on-status-rejected',
  ยกเลิกการสมัคร: 'bg-status-cancelled-bg text-on-status-cancelled',
};

const MEMBER_STYLES: Record<MemberStatus, string> = {
  สมาชิกประจำการ: 'bg-status-approved-bg text-on-status-approved',
  พักการปฏิบัติหน้าที่: 'bg-status-pending-bg text-on-status-pending',
  ปลดประจำการ: 'bg-status-cancelled-bg text-on-status-cancelled',
};

const ACTION_STYLES: Record<HistoryAction, string> = {
  อนุมัติผู้สมัคร: 'bg-status-approved-bg text-on-status-approved',
  ไม่อนุมัติ: 'bg-status-rejected-bg text-on-status-rejected',
  'ปรับขั้น / เลื่อนยศ': 'bg-status-progress-bg text-on-status-progress',
  อัปเดตคะแนน: 'bg-status-pending-bg text-on-status-pending',
  แก้ไขข้อมูลสมาชิก: 'bg-status-progress-bg text-on-status-progress',
  ลบสมาชิก: 'bg-status-rejected-bg text-on-status-rejected',
  'อนุมัติบัญชี Google': 'bg-status-approved-bg text-on-status-approved',
  'ปฏิเสธบัญชี Google': 'bg-status-rejected-bg text-on-status-rejected',
  อัปเดตการตั้งค่า: 'bg-primary-container text-on-primary-container',
};

export function ApplicantStatusBadge({ status }: { status: ApplicantStatus }) {
  const label = (status || '').trim() || 'รอตรวจสอบ';
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
        APPLICANT_STYLES[status] || 'bg-status-cancelled-bg text-on-status-cancelled'
      }`}
    >
      {label}
    </span>
  );
}

export function MemberStatusBadge({ status }: { status: MemberStatus }) {
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
        MEMBER_STYLES[status] || 'bg-status-cancelled-bg text-on-status-cancelled'
      }`}
    >
      {status}
    </span>
  );
}

export function HistoryActionBadge({ action }: { action: HistoryAction }) {
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
        ACTION_STYLES[action] || 'bg-status-cancelled-bg text-on-status-cancelled'
      }`}
    >
      {action}
    </span>
  );
}
