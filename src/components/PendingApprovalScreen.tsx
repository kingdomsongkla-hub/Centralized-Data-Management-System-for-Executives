import { useState } from 'react';
import { Hourglass, LogOut, RefreshCw } from 'lucide-react';
import type { ExecUser } from '../types/portal';

interface PendingApprovalScreenProps {
  profile: ExecUser;
  onRefreshStatus: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function PendingApprovalScreen({
  profile,
  onRefreshStatus,
  onSignOut,
}: PendingApprovalScreenProps) {
  const [checking, setChecking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleCheck = async () => {
    setChecking(true);
    try {
      await onRefreshStatus();
      setToast('ตรวจสอบล่าสุดเมื่อสักครู่: ยังรอการกำหนดสิทธิ์จากระดับสั่งการ');
    } finally {
      setChecking(false);
    }
  };

  const isRejected = profile.status === 'rejected';

  return (
    <div className="min-h-screen mesh-bg text-on-surface relative overflow-x-hidden flex items-center justify-center p-4 sm:p-6">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute bottom-0 -right-20 w-96 h-96 rounded-full bg-accent-cyan/15 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-info/10 blur-3xl" />
        <img
          src="/assets/aistudio/_____________________________________________________instagram_post_4a3d324c.png"
          alt=""
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] max-w-[85vw] opacity-[0.06] select-none"
        />
      </div>

      <main className="relative z-10 w-full max-w-lg">
        <div className="glass-panel-lg rounded-[20px] overflow-hidden">
          <div className="p-6 sm:p-8 flex flex-col items-center text-center gap-4">
            {/* Brand Header */}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary-container border border-accent-cyan/35 overflow-hidden shrink-0">
                <img
                  src="/assets/aistudio/_____________________________________________________instagram_post_4a3d324c.png"
                  alt="ตราสัญลักษณ์เว็บไซต์"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-xs font-semibold text-primary">RTN &amp; RTP Executive Portal</span>
            </div>

            {/* Google Profile Avatar */}
            <div className="relative mt-1">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent-cyan border-2 border-surface flex items-center justify-center text-on-primary text-2xl font-semibold btn-glow overflow-hidden">
                {profile.photoURL && !imgFailed ? (
                  <img
                    src={profile.photoURL}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{profile.initials || 'ผบ'}</span>
                )}
              </div>
              <div className="w-7 h-7 rounded-full bg-white border-2 border-outline-variant flex items-center justify-center absolute -bottom-1 -right-1 shadow">
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              </div>
            </div>

            {/* Name & Email */}
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold text-on-surface">{profile.displayName}</h1>
              <p className="font-mono text-xs text-primary">{profile.email}</p>
            </div>

            {/* Glowing Status Badge */}
            <span
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border ${
                isRejected
                  ? 'bg-status-rejected-bg border-on-status-rejected/40 text-on-status-rejected'
                  : 'bg-status-pending-bg border-on-status-pending/40 text-on-status-pending amber-glow'
              }`}
            >
              <Hourglass className="w-4 h-4" />
              <span>
                {isRejected ? 'คำขอถูกปฏิเสธโดยระดับสั่งการ' : 'รอการอนุมัติจากระดับสั่งการ'}
              </span>
            </span>

            {/* Explanation Box */}
            <div className="glass-pill rounded-2xl p-4 w-full">
              <p className="text-sm text-on-surface leading-relaxed">
                {isRejected
                  ? 'บัญชีของคุณยังไม่ได้รับอนุญาตให้เข้าใช้งานพอร์ทัลผู้บริหาร กรุณาติดต่อผู้ดูแลระดับสั่งการหากคิดว่ามีความผิดพลาด'
                  : 'บัญชีของคุณได้รับการยืนยันแล้ว กรุณารอผู้ดูแลระดับสั่งการตรวจสอบและกำหนดระดับสิทธิ์ก่อนเข้าใช้งานระบบ'}
              </p>
            </div>

            {/* Refresh Toast */}
            {toast && (
              <div className="w-full p-3 rounded-xl bg-status-progress-bg border border-on-status-progress/40 text-on-status-progress text-xs flex items-center justify-center gap-2">
                <RefreshCw className={`w-4 h-4 shrink-0 ${checking ? 'animate-spin' : ''}`} />
                <span>{toast}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="w-full flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                disabled={checking}
                onClick={handleCheck}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-primary hover:bg-primary-hover text-on-primary rounded-xl text-sm font-medium btn-glow transition-all disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                <span>ตรวจสอบสถานะอีกครั้ง</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 glass-pill hover:bg-error hover:text-on-error text-on-surface rounded-xl text-sm font-medium transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </div>

          <footer className="px-6 py-3 border-t border-outline-variant/50 text-center">
            <p className="text-xs text-on-surface-variant">
              หากรอนานเกิน 24 ชั่วโมง กรุณาติดต่อผู้บังคับบัญชาระดับสั่งการ
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}
