import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ClipboardCheck,
  Crown,
  FileText,
  History,
  Home,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  UserCircle,
  Users,
} from 'lucide-react';
import { isOwnerEmail, OWNER_EMAIL } from '../lib/firebase';
import {
  ROLE_LABELS,
  type ActiveRole,
  type ExecUser,
  type ScreenId,
} from '../types/portal';

interface AppShellProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  title: string;
  headerBadge?: { label: string; className: string };
  showBackToMembers?: boolean;
  profile: ExecUser;
  effectiveRole: ActiveRole;
  onRefresh: () => void;
  refreshing: boolean;
  onSignOut: () => void;
  onLockNow: () => void;
  children: ReactNode;
  maxWidthClass?: string;
  pendingApplicantsCount?: number;
  pendingGoogleCount?: number;
}

export function AppShell({
  activeScreen,
  onNavigate,
  title,
  headerBadge,
  showBackToMembers,
  profile,
  effectiveRole,
  onRefresh,
  refreshing,
  onSignOut,
  onLockNow,
  children,
  maxWidthClass = 'max-w-7xl',
  pendingApplicantsCount = 0,
  pendingGoogleCount = 0,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [avatarErr, setAvatarErr] = useState(false);
  const isOwner = isOwnerEmail(profile.email);

  const navClick = (screen: ScreenId) => {
    onNavigate(screen);
    setSidebarOpen(false);
  };

  const navItemClass = (isActive: boolean) =>
    `w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? 'bg-primary text-on-primary shadow-sm border border-primary/80'
        : 'text-on-surface-variant hover:bg-primary-container/50 hover:text-primary border border-transparent'
    }`;

  return (
    <div className="min-h-screen mesh-bg text-on-surface relative overflow-x-hidden">
      {/* Ambient Orbs & Subtle Emblem Watermark */}
      <div aria-hidden="true" className="no-print pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute bottom-10 right-10 w-80 h-80 rounded-full bg-accent-cyan/15 blur-3xl" />
        <img
          src="/assets/aistudio/_____________________________________________________instagram_post_4a3d324c.png"
          alt=""
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] max-w-[80vw] opacity-[0.045] select-none"
        />
      </div>

      <div className="relative z-10 min-h-screen flex p-0 lg:p-4 gap-4">
        {/* Mobile Backdrop */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="no-print fixed inset-0 bg-canvas-slate/35 backdrop-blur-xs z-30 lg:hidden"
          />
        )}

        {/* Floating Translucent Glass Left Sidebar */}
        <aside
          className={`no-print fixed lg:sticky top-0 lg:top-4 left-0 z-40 w-[268px] h-screen lg:h-[calc(100vh-32px)] glass-panel lg:rounded-[20px] flex flex-col justify-between transform transition-transform duration-200 shrink-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="flex flex-col min-h-0 overflow-y-auto">
            <div className="h-16 px-5 flex items-center gap-3 border-b border-outline-variant/60 shrink-0">
              <div className="w-10 h-10 rounded-xl bg-primary-container border border-accent-cyan/30 overflow-hidden shrink-0 shadow-sm">
                <img
                  src="/assets/aistudio/_____________________________________________________instagram_post_4a3d324c.png"
                  alt="ตราสัญลักษณ์เว็บไซต์"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-base font-bold text-on-surface leading-tight whitespace-nowrap">
                  RTN &amp; RTP
                </p>
                <p className="text-xs font-medium text-primary whitespace-nowrap">Executive Portal</p>
              </div>
            </div>

            <nav aria-label="เมนูผู้บริหาร" className="p-3 flex flex-col gap-1">
              <button
                type="button"
                onClick={() => navClick('home')}
                aria-current={activeScreen === 'home' ? 'page' : undefined}
                className={navItemClass(activeScreen === 'home')}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Home className="w-4 h-4 shrink-0" />
                  <span className="truncate whitespace-nowrap">หน้าแรก (ศูนย์รวม)</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => navClick('dashboard')}
                aria-current={activeScreen === 'dashboard' ? 'page' : undefined}
                className={navItemClass(activeScreen === 'dashboard')}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span className="truncate whitespace-nowrap">ภาพรวมผู้บริหาร</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => navClick('applicants')}
                aria-current={activeScreen === 'applicants' ? 'page' : undefined}
                className={navItemClass(activeScreen === 'applicants')}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ClipboardCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate whitespace-nowrap">คิวผู้สมัคร</span>
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-status-approved-bg text-on-status-approved shrink-0">
                  {profile.notifyNewApplicants && pendingApplicantsCount > 0
                    ? `Sheets · ${pendingApplicantsCount}`
                    : 'Sheets'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navClick('members')}
                aria-current={
                  activeScreen === 'members' || activeScreen === 'member-detail'
                    ? 'page'
                    : undefined
                }
                className={navItemClass(
                  activeScreen === 'members' || activeScreen === 'member-detail'
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Users className="w-4 h-4 shrink-0" />
                  <span className="truncate whitespace-nowrap">ฐานข้อมูลสมาชิก</span>
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-status-pending-bg text-on-status-pending shrink-0">
                  Firebase
                </span>
              </button>

              <button
                type="button"
                onClick={() => navClick('history')}
                aria-current={activeScreen === 'history' ? 'page' : undefined}
                className={navItemClass(activeScreen === 'history')}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <History className="w-4 h-4 shrink-0" />
                  <span className="truncate whitespace-nowrap">ประวัติการดำเนินการ</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => navClick('official-report')}
                aria-current={activeScreen === 'official-report' ? 'page' : undefined}
                className={navItemClass(activeScreen === 'official-report')}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span className="truncate whitespace-nowrap">ส่วนเอกสารราชการ</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => navClick('settings')}
                aria-current={activeScreen === 'settings' ? 'page' : undefined}
                className={navItemClass(activeScreen === 'settings')}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Settings className="w-4 h-4 shrink-0" />
                  <span className="truncate whitespace-nowrap">ตั้งค่าระบบ</span>
                </span>
                {effectiveRole === 'command' &&
                profile.notifyGoogleRequests &&
                pendingGoogleCount > 0 ? (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-status-pending-bg text-on-status-pending shrink-0 tabular-nums">
                    {pendingGoogleCount}
                  </span>
                ) : (
                  <ShieldCheck
                    className={`w-4 h-4 shrink-0 ${
                      activeScreen === 'settings' ? 'text-on-primary' : 'text-primary'
                    }`}
                  />
                )}
              </button>

              {effectiveRole === 'command' && (
                <button
                  type="button"
                  onClick={() => navClick('role-permissions')}
                  aria-current={activeScreen === 'role-permissions' ? 'page' : undefined}
                  className={navItemClass(activeScreen === 'role-permissions')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <SlidersHorizontal className="w-4 h-4 shrink-0" />
                    <span className="truncate whitespace-nowrap">กำหนดสิทธิ์แต่ละระดับ</span>
                  </span>
                  <ShieldCheck
                    className={`w-4 h-4 shrink-0 ${
                      activeScreen === 'role-permissions' ? 'text-on-primary' : 'text-primary'
                    }`}
                  />
                </button>
              )}

              <button
                type="button"
                onClick={() => navClick('profile')}
                aria-current={activeScreen === 'profile' ? 'page' : undefined}
                className={navItemClass(activeScreen === 'profile')}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <UserCircle className="w-4 h-4 shrink-0" />
                  <span className="truncate whitespace-nowrap">ตั้งค่าโปรไฟล์ส่วนตัว</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => navClick('access-matrix')}
                aria-current={activeScreen === 'access-matrix' ? 'page' : undefined}
                className={navItemClass(activeScreen === 'access-matrix')}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span className="truncate whitespace-nowrap">ตารางสิทธิ์การใช้งาน</span>
                </span>
              </button>
            </nav>
          </div>

          {/* Sidebar Footer: Glass Profile Card */}
          <div className="p-3 border-t border-outline-variant/40 shrink-0">
            <div className="glass-pill rounded-2xl p-3 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => navClick('profile')}
                className="flex items-center gap-3 text-left hover:opacity-90 transition-opacity"
              >
                <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 text-xs font-semibold overflow-hidden">
                  {profile.photoURL && !avatarErr ? (
                    <img
                      src={profile.photoURL}
                      alt={profile.displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarErr(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{profile.initials || 'ผบ'}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-on-surface truncate">
                    {profile.displayName}
                  </p>
                  <p className="font-mono text-[11px] text-primary truncate">
                    {isOwner ? OWNER_EMAIL : profile.email}
                  </p>
                  {isOwner ? (
                    <span className="owner-badge-glow inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-on-primary text-[11px] font-semibold mt-1 whitespace-nowrap">
                      <Crown className="w-3 h-3 text-status-pending-bg shrink-0" />
                      <span>ระดับสั่งการ (Owner)</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold mt-1 whitespace-nowrap">
                      {ROLE_LABELS[effectiveRole]}
                    </span>
                  )}
                </div>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl glass-pill hover:bg-error hover:text-on-error text-on-surface-variant text-xs font-medium transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0 gap-4 p-3 lg:p-0">
          {/* Sticky Glass Top Bar */}
          <header className="no-print sticky top-3 lg:top-4 z-20 min-h-[64px] glass-panel rounded-2xl px-4 py-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="เปิดเมนูนำทาง"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl glass-pill text-on-surface shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              {showBackToMembers && (
                <button
                  type="button"
                  onClick={() => onNavigate('members')}
                  aria-label="กลับหน้ารายชื่อสมาชิก"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl glass-pill hover:bg-primary-container/50 text-on-surface shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <h1 className="text-lg sm:text-xl font-semibold text-on-surface truncate">
                {title}
              </h1>
              {headerBadge && (
                <span
                  className={`hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 ${headerBadge.className}`}
                >
                  {headerBadge.label}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                className={`${
                  isOwner && effectiveRole === 'command'
                    ? 'owner-badge-glow text-on-primary'
                    : 'glass-pill text-on-surface'
                } rounded-full px-3 py-1.5 inline-flex items-center gap-1.5`}
                aria-label="สถานะระดับสิทธิ์ของคุณ"
              >
                {isOwner && effectiveRole === 'command' ? (
                  <>
                    <Crown className="w-4 h-4 text-status-pending-bg shrink-0" />
                    <span className="text-xs font-semibold whitespace-nowrap">
                      ระดับสั่งการ (Owner)
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-xs font-medium whitespace-nowrap">
                      {ROLE_LABELS[effectiveRole]}
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={onLockNow}
                title="พักหน้าจอเพื่อความปลอดภัย"
                aria-label="พักหน้าจอเพื่อความปลอดภัย"
                className="inline-flex items-center justify-center w-9 h-9 glass-pill hover:bg-primary-container/50 text-on-surface rounded-xl transition-colors shrink-0"
              >
                <Lock className="w-4 h-4 text-primary" />
              </button>

              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 glass-pill hover:bg-primary-container/50 text-on-surface rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">รีเฟรช</span>
              </button>
            </div>
          </header>

          <main className={`flex-1 ${maxWidthClass} w-full mx-auto flex flex-col gap-5 pb-6`}>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
