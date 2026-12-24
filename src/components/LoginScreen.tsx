import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Hourglass, Lock, LogIn, ShieldCheck, User } from 'lucide-react';

interface LoginScreenProps {
  onGoogleLogin: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

export function LoginScreen({ onGoogleLogin, loading, error }: LoginScreenProps) {
  const [username, setUsername] = useState('cmd_thanakorn');
  const [password, setPassword] = useState('••••••••••••');
  const [showPwd, setShowPwd] = useState(false);
  const [credentialNote, setCredentialNote] = useState<string | null>(null);
  const [googlePendingNote, setGooglePendingNote] = useState(false);

  const handleGoogleClick = async () => {
    setCredentialNote(null);
    setGooglePendingNote(true);
    await onGoogleLogin();
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    setGooglePendingNote(false);
    setCredentialNote(
      'ระบบเชื่อมต่อการยืนยันตัวตนผ่าน Google Account (Firebase Auth) กรุณาคลิก "เข้าสู่ระบบด้วย Google" ด้านบนเพื่อยืนยันสิทธิ์ผู้บริหาร'
    );
  };

  return (
    <div className="min-h-screen mesh-bg text-on-surface relative overflow-x-hidden flex items-center justify-center p-4 sm:p-6">
      {/* Ambient Glowing Orbs & Emblem Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute bottom-0 -right-20 w-96 h-96 rounded-full bg-accent-cyan/15 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-info/10 blur-3xl" />
        <img
          src="/assets/aistudio/_____________________________________________________instagram_post_4a3d324c.png"
          alt=""
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] max-w-[90vw] opacity-[0.06] select-none"
        />
      </div>

      <main className="relative z-10 w-full max-w-md">
        <div className="glass-panel-lg rounded-[20px] overflow-hidden">
          <div className="p-6 sm:p-8">
            <header className="flex flex-col items-center text-center gap-3 mb-8">
              <div className="w-20 h-20 rounded-2xl bg-primary-container border border-accent-cyan/35 overflow-hidden btn-glow">
                <img
                  src="/assets/aistudio/_____________________________________________________instagram_post_4a3d324c.png"
                  alt="ตราสัญลักษณ์เว็บไซต์"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                  Executive Command Portal
                </span>
                <h1 className="text-xl font-semibold text-on-surface text-balance leading-snug">
                  ระบบบริหารงานกำลังพลระดับผู้บริหาร
                </h1>
                <p className="text-xs text-on-surface-variant">
                  Royal Thai Navy &amp; Royal Thai Police Roleplay
                </p>
              </div>
            </header>

            <div className="flex flex-col gap-3 mb-4">
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleClick}
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 bg-white hover:bg-surface-container border border-outline text-canvas-slate rounded-xl font-semibold text-sm transition-colors shadow-sm disabled:opacity-60"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
                <span>{loading ? 'กำลังตรวจสอบสิทธิ์...' : 'เข้าสู่ระบบด้วย Google'}</span>
              </button>

              <p className="text-xs text-on-surface-variant text-center leading-relaxed">
                บัญชี Google ใหม่ต้องได้รับการอนุมัติและกำหนดระดับสิทธิ์จากระดับสั่งการก่อนเข้าใช้งาน
                <span className="block text-on-status-pending font-medium mt-1">
                  บัญชีเจ้าของระบบ (Owner): <span className="font-mono">kingdomsongkla@gmail.com</span>
                </span>
              </p>

              {googlePendingNote && !error && (
                <div className="p-3 rounded-xl bg-status-pending-bg/90 border border-on-status-pending/40 text-on-status-pending text-xs flex items-center gap-2.5">
                  <Hourglass className="w-4 h-4 shrink-0" />
                  <span>กำลังตรวจสอบสิทธิ์บัญชี Google หากยังไม่ได้รับอนุมัติจะนำไปยังหน้ารอการอนุมัติ</span>
                </div>
              )}

              {error && (
                <div className="p-3 rounded-xl bg-status-rejected-bg/90 border border-on-status-rejected/40 text-on-status-rejected text-xs flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-outline-variant/60" />
                <span className="px-3 text-xs text-on-surface-variant">หรือ</span>
                <div className="flex-grow border-t border-outline-variant/60" />
              </div>
            </div>

            <form className="flex flex-col gap-4" onSubmit={handleFormSubmit}>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface">
                  ชื่อผู้ใช้งาน (Executive Username)
                </span>
                <div className="relative flex items-center">
                  <User
                    aria-hidden="true"
                    className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="cmd_username"
                    required
                    className="glass-input w-full pl-10 pr-3 py-2.5 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/70"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface">รหัสผ่าน (Password)</span>
                <div className="relative flex items-center">
                  <Lock
                    aria-hidden="true"
                    className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
                  />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    required
                    className="glass-input w-full pl-10 pr-10 py-2.5 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/70"
                  />
                  <button
                    type="button"
                    aria-label={showPwd ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 text-on-surface-variant hover:text-on-surface"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              {credentialNote && (
                <div className="p-3 rounded-xl bg-status-progress-bg/85 border border-on-status-progress/30 text-on-status-progress text-xs leading-relaxed">
                  {credentialNote}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-primary hover:bg-primary-hover text-on-primary rounded-xl text-sm font-semibold btn-glow transition-all"
              >
                <LogIn className="w-4 h-4" />
                <span>เข้าสู่ระบบผู้บริหาร (Sign In)</span>
              </button>
            </form>
          </div>

          <footer className="px-6 py-3 border-t border-outline-variant/50 text-center">
            <p className="text-xs text-on-surface-variant">
              จำกัดสิทธิ์เฉพาะเจ้าหน้าที่ระดับ Command / Operations / Directorate
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}
