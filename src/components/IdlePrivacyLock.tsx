import { LockOpen, LogOut, ShieldAlert } from 'lucide-react';

interface IdlePrivacyLockProps {
  onContinue: () => void;
  onSignOut: () => void;
}

const EMBLEM_SRC =
  '/assets/aistudio/_____________________________________________________instagram_post_4a3d324c.png';

export function IdlePrivacyLock({ onContinue, onSignOut }: IdlePrivacyLockProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="idle-lock-title"
      className="no-print fixed inset-0 z-[100] frosted-lock-layer flex items-center justify-center p-4 sm:p-6"
    >
      {/* Subtle Ambient Orbs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-20 left-1/4 w-96 h-96 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute -bottom-20 right-1/4 w-96 h-96 rounded-full bg-accent-cyan/15 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md glass-panel-lg rounded-[20px] p-6 sm:p-8 flex flex-col items-center text-center gap-6">
        {/* Centered Brand Emblem */}
        <div className="w-20 h-20 rounded-2xl bg-primary-container border border-accent-cyan/35 overflow-hidden flex items-center justify-center btn-glow shrink-0">
          <img
            src={EMBLEM_SRC}
            alt="โลโก้ระบบทะเบียนราษฎร์"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Security Notice */}
        <div className="flex flex-col items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-pending-bg text-on-status-pending text-xs font-semibold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>ไม่มีการใช้งานเกิน 5 นาที</span>
          </span>
          <h2 id="idle-lock-title" className="text-xl font-bold text-on-surface mt-1">
            ระบบทะเบียนราษฎร์
          </h2>
          <p className="text-sm font-semibold text-primary">
            เพื่อความปลอดภัย ป้องกันการรั่วไหลของข้อมูล
          </p>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            ระบบได้พักหน้าจอและปิดบังข้อมูลชั่วคราวเนื่องจากไม่มีการกดหรือเคลื่อนไหวเกิน 5 นาที
            กรุณากดปุ่มด้านล่างเพื่อเข้าใช้งานต่อ
          </p>
        </div>

        {/* Actions */}
        <div className="w-full flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onContinue}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-primary hover:bg-primary-hover text-on-primary rounded-xl text-sm font-semibold btn-glow transition-colors"
          >
            <LockOpen className="w-4 h-4" />
            <span>ดำเนินการต่อ</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center justify-center gap-1.5 py-2 text-on-surface-variant hover:text-error text-xs font-medium transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </div>
    </div>
  );
}
