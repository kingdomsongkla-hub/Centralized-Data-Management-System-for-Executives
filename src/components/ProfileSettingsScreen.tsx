import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  BadgeCheck,
  Camera,
  CheckCircle2,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ROLE_LABELS,
  getInitials,
  type ActiveRole,
  type ExecUser,
  type SystemConfigRecord,
} from '../types/portal';

interface ProfileSettingsScreenProps {
  profile: ExecUser;
  effectiveRole: ActiveRole;
  config: Pick<SystemConfigRecord, 'agencies'>;
  onSaveProfile: (updates: {
    displayName: string;
    initials: string;
    photoURL: string;
    robloxName: string;
    discordName: string;
    agency: string;
    notifyNewApplicants: boolean;
    notifyGoogleRequests: boolean;
  }) => Promise<void>;
}

export function ProfileSettingsScreen({
  profile,
  effectiveRole,
  config,
  onSaveProfile,
}: ProfileSettingsScreenProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [photoURL, setPhotoURL] = useState(profile.photoURL || '');
  const [robloxName, setRobloxName] = useState(profile.robloxName || '');
  const [discordName, setDiscordName] = useState(profile.discordName || '');
  const [agency, setAgency] = useState(profile.agency || config.agencies[0] || 'Royal Thai Navy');
  const [notifyNewApplicants, setNotifyNewApplicants] = useState(profile.notifyNewApplicants);
  const [notifyGoogleRequests, setNotifyGoogleRequests] = useState(profile.notifyGoogleRequests);

  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setPhotoURL(profile.photoURL || '');
    setRobloxName(profile.robloxName || '');
    setDiscordName(profile.discordName || '');
    setAgency(profile.agency || config.agencies[0] || 'Royal Thai Navy');
    setNotifyNewApplicants(profile.notifyNewApplicants);
    setNotifyGoogleRequests(profile.notifyGoogleRequests);
  }, [profile, config.agencies]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setUploadNotice('ไฟล์รูปมีขนาดเกิน 2 MB กรุณาเลือกไฟล์ขนาดเล็กกว่านี้');
      return;
    }
    setUploadNotice(null);
    // For Firestore safety (maxLength 600 on photoURL), keep Google/external URL in DB
    // and show instant preview in the avatar UI while warning if local base64 exceeds limit.
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === 'string') {
        setPhotoURL(result);
        setImgErr(false);
        setUploadNotice('แสดงตัวอย่างรูปโปรไฟล์แล้ว กด "บันทึกโปรไฟล์" เพื่ออัปเดตข้อมูล (เก็บเฉพาะลิงก์รูปภาพในฐานข้อมูล)');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetAvatar = () => {
    setPhotoURL('');
    setImgErr(false);
    setUploadNotice(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const nextName = displayName.trim() || profile.displayName;
      // Avoid storing huge base64 data URLs inside Firestore (security rules cap photoURL at 600 chars)
      const safePhotoUrl = photoURL.startsWith('data:')
        ? profile.photoURL?.startsWith('http')
          ? profile.photoURL
          : ''
        : photoURL.trim().slice(0, 600);

      await onSaveProfile({
        displayName: nextName.slice(0, 100),
        initials: getInitials(nextName).slice(0, 8),
        photoURL: safePhotoUrl,
        robloxName: robloxName.trim().slice(0, 80),
        discordName: discordName.trim().slice(0, 80),
        agency: agency.trim().slice(0, 80),
        notifyNewApplicants,
        notifyGoogleRequests,
      });
      setSavedToast(true);
    } finally {
      setSaving(false);
    }
  };

  const previewInitials = getInitials(displayName || profile.displayName);

  return (
    <div className="flex flex-col gap-4">
      {/* Save Toast */}
      {savedToast && (
        <div className="glass-panel rounded-2xl p-3 border border-on-status-approved/40 bg-status-approved-bg/80 text-on-status-approved flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span className="text-sm font-medium">
              บันทึกการตั้งค่าโปรไฟล์และรูปประจำตัวเรียบร้อยแล้ว
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSavedToast(false)}
            className="text-on-status-approved hover:opacity-80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Section 1: Profile Avatar Card */}
      <section className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div className="relative shrink-0">
          <div className="w-28 h-28 rounded-full bg-gradient-to-br from-primary to-accent-cyan border-2 border-accent-cyan/50 flex items-center justify-center text-on-primary text-3xl font-bold overflow-hidden btn-glow">
            {photoURL && !imgErr ? (
              <img
                src={photoURL}
                alt="รูปโปรไฟล์"
                referrerPolicy="no-referrer"
                onError={() => setImgErr(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{previewInitials}</span>
            )}
          </div>
          <button
            type="button"
            aria-label="เปลี่ยนรูปโปรไฟล์"
            onClick={() => fileRef.current?.click()}
            className="w-9 h-9 rounded-full bg-primary hover:bg-primary-hover border-2 border-canvas-slate text-on-primary flex items-center justify-center absolute bottom-0 right-0 shadow-lg"
          >
            <Camera className="w-4 h-4" />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={handleFileChange}
          />
        </div>

        <div className="flex-1 flex flex-col items-center sm:items-start text-center sm:text-left gap-3">
          <div>
            <h2 className="text-lg font-semibold text-on-surface">
              รูปโปรไฟล์ผู้ใช้งาน (Profile Photo)
            </h2>
            <p className="text-xs text-on-surface-variant mt-1">
              รูปโปรไฟล์นี้จะแสดงบนแถบเมนูด้านข้างและบันทึกประวัติการดำเนินการ รองรับไฟล์ JPG, PNG,
              WebP ขนาดไม่เกิน 2 MB
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-medium transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>อัปโหลดรูปใหม่</span>
            </button>
            <button
              type="button"
              onClick={handleResetAvatar}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl glass-pill hover:bg-status-rejected-bg hover:text-on-status-rejected text-on-surface-variant text-xs font-medium transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>ใช้ตัวอักษรย่อแทน</span>
            </button>
          </div>
          {uploadNotice && (
            <p className="text-xs text-accent-cyan">{uploadNotice}</p>
          )}
        </div>
      </section>

      {/* Section 2: Personal Information */}
      <section className="glass-panel rounded-2xl p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-variant/40">
          <div>
            <h2 className="text-lg font-semibold text-on-surface">
              ข้อมูลบัญชีและตัวตน (Account Details)
            </h2>
            <p className="text-xs text-on-surface-variant">
              แก้ไขชื่อที่แสดง ชื่อในเกม และช่องทางติดต่อของคุณ
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-approved-bg text-on-status-approved text-xs font-semibold">
            <BadgeCheck className="w-4 h-4" />
            <span>Google Connected</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">
              ชื่อที่แสดง (Display Name)
            </span>
            <input
              type="text"
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">
              อีเมล Google ที่เชื่อมต่อ
            </span>
            <input
              type="email"
              value={profile.email}
              disabled
              className="glass-input w-full px-3 py-2 rounded-xl font-mono text-xs text-accent-cyan opacity-75"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">Name in Roblox</span>
            <input
              type="text"
              maxLength={80}
              value={robloxName}
              onChange={(e) => setRobloxName(e.target.value)}
              placeholder="Thanakorn_CMD"
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">Name in Discord</span>
            <input
              type="text"
              maxLength={80}
              value={discordName}
              onChange={(e) => setDiscordName(e.target.value)}
              placeholder="adm.thanakorn"
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">
              หน่วยงานหลัก (Agency)
            </span>
            <select
              value={agency}
              onChange={(e) => setAgency(e.target.value)}
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface"
            >
              {config.agencies.map((ag) => (
                <option key={ag} className="bg-surface text-on-surface" value={ag}>
                  {ag}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">
              ระดับสิทธิ์ปัจจุบัน (Assigned Role)
            </span>
            <input
              type="text"
              value={ROLE_LABELS[effectiveRole]}
              disabled
              className="glass-input w-full px-3 py-2 rounded-xl text-sm text-on-surface-variant opacity-75"
            />
          </label>
        </div>
      </section>

      {/* Section 3: Notification Preferences */}
      <section className="glass-panel rounded-2xl p-6 flex flex-col gap-5">
        <div className="pb-4 border-b border-outline-variant/40">
          <h2 className="text-lg font-semibold text-on-surface">
            การแจ้งเตือนและความปลอดภัย (Preferences)
          </h2>
          <p className="text-xs text-on-surface-variant">
            ตั้งค่าการแจ้งเตือนการทำงานในพอร์ทัลผู้บริหาร
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <label className="glass-pill rounded-2xl p-4 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-on-surface">
                แจ้งเตือนเมื่อมีใบสมัครใหม่จาก Google Sheets
              </p>
              <p className="text-xs text-on-surface-variant">
                แสดงป้ายแจ้งเตือนบนเมนูคิวผู้สมัครเมื่อมีผู้สมัครเข้ามาใหม่
              </p>
            </div>
            <input
              type="checkbox"
              checked={notifyNewApplicants}
              onChange={(e) => setNotifyNewApplicants(e.target.checked)}
              className="w-5 h-5 rounded bg-surface border-outline accent-primary"
            />
          </label>

          <label className="glass-pill rounded-2xl p-4 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-on-surface">
                แจ้งเตือนคำขอเข้าสู่ระบบด้วย Google
              </p>
              <p className="text-xs text-on-surface-variant">
                รับการแจ้งเตือนเมื่อมีผู้ใช้ใหม่รออนุมัติสิทธิ์ (เฉพาะระดับสั่งการ)
              </p>
            </div>
            <input
              type="checkbox"
              checked={notifyGoogleRequests}
              onChange={(e) => setNotifyGoogleRequests(e.target.checked)}
              className="w-5 h-5 rounded bg-surface border-outline accent-primary"
            />
          </label>
        </div>

        <div className="pt-4 border-t border-outline-variant/40 flex justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-primary to-info hover:from-primary-hover hover:to-primary text-on-primary text-sm font-medium btn-glow transition-all disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'กำลังบันทึก...' : 'บันทึกโปรไฟล์'}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
