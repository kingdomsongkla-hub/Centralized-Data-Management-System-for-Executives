import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import {
  auth,
  clampStr,
  db,
  googleProvider,
  handleFirestoreError,
  isOwnerEmail,
  OperationType,
  sanitizeId,
  testConnection,
} from './lib/firebase';
import { seedStarterPortalData } from './lib/starterData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { PendingApprovalScreen } from './components/PendingApprovalScreen';
import { AppShell } from './components/AppShell';
import { HomeScreen } from './components/HomeScreen';
import { DashboardScreen } from './components/DashboardScreen';
import { ApplicantsScreen } from './components/ApplicantsScreen';
import { MembersScreen } from './components/MembersScreen';
import { MemberDetailScreen } from './components/MemberDetailScreen';
import { HistoryLogScreen } from './components/HistoryLogScreen';
import { OfficialReportScreen } from './components/OfficialReportScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { RolePermissionsScreen } from './components/RolePermissionsScreen';
import { ProfileSettingsScreen } from './components/ProfileSettingsScreen';
import { AccessMatrixScreen } from './components/AccessMatrixScreen';
import { IdlePrivacyLock } from './components/IdlePrivacyLock';
import {
  DEFAULT_APPS_SCRIPT_URL,
  DEFAULT_CONFIG,
  DEFAULT_ROLE_PERMISSIONS,
  formatIsoShortTimestamp,
  formatThaiTimestamp,
  getInitials,
  isPendingApplicantStatus,
  normalizeApplicantStatus,
  normalizeAppsScriptUrl,
  type ActiveRole,
  type AdminAccount,
  type ApplicantRecord,
  type ApplicantStatus,
  type ExecUser,
  type HistoryAction,
  type HistoryLogRecord,
  type MemberRecord,
  type MemberStatus,
  type RolePermissionsConfig,
  type ScreenId,
  type SystemConfigRecord,
} from './types/portal';

function PortalApp() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ExecUser | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [previewRole, setPreviewRole] = useState<ActiveRole | null>(null);
  const [isIdleLocked, setIsIdleLocked] = useState(false);

  const [applicants, setApplicants] = useState<ApplicantRecord[]>([]);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [historyLogs, setHistoryLogs] = useState<HistoryLogRecord[]>([]);
  const [adminAccounts, setAdminAccounts] = useState<AdminAccount[]>([]);
  const [pendingUsers, setPendingUsers] = useState<ExecUser[]>([]);
  const [approvedUsers, setApprovedUsers] = useState<ExecUser[]>([]);
  const [config, setConfig] = useState<SystemConfigRecord>({
    ...DEFAULT_CONFIG,
    updatedByUid: '',
  });
  const [rolePermissions, setRolePermissions] = useState<RolePermissionsConfig>(
    DEFAULT_ROLE_PERMISSIONS
  );

  const [dataLoading, setDataLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [syncingSheets, setSyncingSheets] = useState(false);
  const [selectedApplicant, setSelectedApplicant] = useState<ApplicantRecord | null>(null);
  const [selectedMember, setSelectedMember] = useState<MemberRecord | null>(null);
  const [bannerMsg, setBannerMsg] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  const showNotice = useCallback((msg: string, tone: 'success' | 'error' = 'success') => {
    setBannerMsg({ text: msg, tone });
  }, []);

  useEffect(() => {
    if (!bannerMsg) return;
    const t = window.setTimeout(() => setBannerMsg(null), bannerMsg.tone === 'error' ? 6000 : 4000);
    return () => window.clearTimeout(t);
  }, [bannerMsg]);

  useEffect(() => {
    void testConnection();
  }, []);

  const loadOrCreateProfile = useCallback(async (user: User): Promise<ExecUser> => {
    const ref = doc(db, 'users', user.uid);
    const isOwner = Boolean(user.emailVerified && isOwnerEmail(user.email));
    const defaultDisplayName = clampStr(
      user.displayName || user.email?.split('@')[0] || 'ผู้บริหาร',
      100
    );
    const defaultInitials = clampStr(getInitials(defaultDisplayName), 8);
    const safePhoto = user.photoURL && user.photoURL.length <= 600 ? user.photoURL : '';

    const hydrateProfile = (raw: Partial<ExecUser>): ExecUser => {
      const displayName = raw.displayName || defaultDisplayName;
      const ts = (raw.requestedAt || raw.createdAt) as { seconds?: number } | undefined;
      return {
        uid: raw.uid || user.uid,
        email: raw.email || clampStr(user.email, 160),
        displayName,
        initials: raw.initials || clampStr(getInitials(displayName), 8) || defaultInitials,
        photoURL: raw.photoURL ?? safePhoto,
        robloxName: raw.robloxName || '',
        discordName: raw.discordName || '',
        agency: raw.agency || 'Royal Thai Navy',
        role: isOwner ? 'command' : (raw.role ?? ''),
        status: isOwner ? 'approved' : (raw.status || 'pending'),
        notifyNewApplicants: raw.notifyNewApplicants ?? true,
        notifyGoogleRequests: raw.notifyGoogleRequests ?? true,
        requestedAt: raw.requestedAt,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
        createdAtLabel: ts?.seconds
          ? formatThaiTimestamp(new Date(ts.seconds * 1000))
          : formatThaiTimestamp(),
      };
    };

    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data() as Partial<ExecUser>;
        if (isOwner && (data.role !== 'command' || data.status !== 'approved')) {
          await updateDoc(ref, {
            role: 'command',
            status: 'approved',
            updatedAt: serverTimestamp(),
          });
        }
        return hydrateProfile(data);
      }

      if (isOwner) {
        const ownerProfile: Record<string, unknown> = {
          uid: user.uid,
          email: clampStr(user.email, 160),
          displayName: defaultDisplayName,
          initials: defaultInitials,
          photoURL: safePhoto,
          robloxName: '',
          discordName: '',
          agency: 'Royal Thai Navy',
          role: 'command',
          status: 'approved',
          notifyNewApplicants: true,
          notifyGoogleRequests: true,
          requestedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(ref, ownerProfile);
        return hydrateProfile(ownerProfile as unknown as Partial<ExecUser>);
      }

      // All other Google accounts: create pending request document in "users"
      const pendingRequest: Record<string, unknown> = {
        uid: user.uid,
        email: clampStr(user.email, 160),
        displayName: defaultDisplayName,
        photoURL: safePhoto,
        role: '',
        status: 'pending',
        requestedAt: serverTimestamp(),
      };

      await setDoc(ref, pendingRequest);
      return hydrateProfile(pendingRequest as unknown as Partial<ExecUser>);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
  }, []);

  const loadPortalData = useCallback(async (userProfile: ExecUser) => {
    if (userProfile.status !== 'approved' || !userProfile.role || userProfile.role === 'pending') return;
    setDataLoading(true);
    try {
      // Load systemConfig
      const cfgRef = doc(db, 'systemConfig', 'portal');
      try {
        const cfgSnap = await getDoc(cfgRef);
        if (cfgSnap.exists()) {
          const data = cfgSnap.data() as Partial<SystemConfigRecord>;
          setConfig({
            agencies: Array.isArray(data.agencies) && data.agencies.length > 0 ? data.agencies : DEFAULT_CONFIG.agencies,
            ranks: Array.isArray(data.ranks) && data.ranks.length > 0 ? data.ranks : DEFAULT_CONFIG.ranks,
            affiliations: Array.isArray(data.affiliations) && data.affiliations.length > 0 ? data.affiliations : DEFAULT_CONFIG.affiliations,
            statuses: Array.isArray(data.statuses) && data.statuses.length > 0 ? data.statuses : DEFAULT_CONFIG.statuses,
            sheetsConnected: typeof data.sheetsConnected === 'boolean' ? data.sheetsConnected : true,
            sheetsUrl:
              data.sheetsUrl && data.sheetsUrl !== 'https://docs.google.com/spreadsheets/d/rtn-rtp-applicants'
                ? data.sheetsUrl
                : DEFAULT_APPS_SCRIPT_URL,
            updatedByUid: data.updatedByUid || userProfile.uid,
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'systemConfig/portal');
      }

      // Load rolePermissions/matrix (falls back gracefully to defaults if not saved yet)
      try {
        const permSnap = await getDoc(doc(db, 'rolePermissions', 'matrix'));
        if (permSnap.exists()) {
          const d = permSnap.data() as Partial<RolePermissionsConfig>;
          setRolePermissions({
            command: { ...DEFAULT_ROLE_PERMISSIONS.command },
            operations: {
              ...DEFAULT_ROLE_PERMISSIONS.operations,
              ...(d.operations || {}),
              manageSystemSettings: false,
            },
            directorate: {
              ...DEFAULT_ROLE_PERMISSIONS.directorate,
              ...(d.directorate || {}),
              manageSystemSettings: false,
            },
            updatedByUid: d.updatedByUid,
            updatedAt: d.updatedAt,
          });
        } else {
          setRolePermissions(DEFAULT_ROLE_PERMISSIONS);
        }
      } catch (err) {
        console.warn('Could not load rolePermissions/matrix, using defaults:', err);
      }

      // Load applicants (bounded list query matching rules)
      try {
        const appQ = query(
          collection(db, 'applicants'),
          where('status', 'in', ['รอตรวจสอบ', 'กำลังดำเนินการ', 'ผ่าน', 'ไม่ผ่าน', 'ยกเลิกการสมัคร']),
          limit(100)
        );
        const appSnap = await getDocs(appQ);
        const rows: ApplicantRecord[] = appSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ApplicantRecord, 'id'>),
        }));
        setApplicants(rows);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'applicants');
      }

      // Load members
      try {
        const memQ = query(
          collection(db, 'members'),
          where('status', 'in', ['สมาชิกประจำการ', 'พักการปฏิบัติหน้าที่', 'ปลดประจำการ']),
          limit(100)
        );
        const memSnap = await getDocs(memQ);
        const rows: MemberRecord[] = memSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MemberRecord, 'id'>),
        }));
        setMembers(rows);
        setSelectedMember((prev) => (prev ? rows.find((r) => r.id === prev.id) || null : null));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'members');
      }

      // Load historyLogs
      try {
        const logQ = query(
          collection(db, 'historyLogs'),
          where('performedByRole', 'in', ['command', 'operations', 'directorate']),
          limit(100)
        );
        const logSnap = await getDocs(logQ);
        const rows: HistoryLogRecord[] = logSnap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<HistoryLogRecord, 'id'>),
          }))
          .sort((a, b) => {
            const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
            const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
            return tb - ta;
          });
        setHistoryLogs(rows);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'historyLogs');
      }

      // Command-only collections
      if (userProfile.role === 'command') {
        try {
          const admQ = query(
            collection(db, 'adminAccounts'),
            where('role', 'in', ['command', 'operations', 'directorate']),
            limit(50)
          );
          const admSnap = await getDocs(admQ);
          setAdminAccounts(
            admSnap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<AdminAccount, 'id'>),
            }))
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'adminAccounts');
        }

        try {
          const mapUserDoc = (d: { id: string; data: () => unknown }): ExecUser => {
            const data = d.data() as Partial<ExecUser>;
            const displayName = data.displayName || data.email?.split('@')[0] || 'ผู้บริหาร';
            const ts = (data.requestedAt || data.createdAt) as { seconds?: number } | undefined;
            return {
              uid: data.uid || d.id,
              id: d.id,
              email: data.email || '',
              displayName,
              initials: data.initials || clampStr(getInitials(displayName), 8),
              photoURL: data.photoURL || '',
              robloxName: data.robloxName || '',
              discordName: data.discordName || '',
              agency: data.agency || 'Royal Thai Navy',
              role: data.role ?? '',
              status: data.status || 'pending',
              notifyNewApplicants: data.notifyNewApplicants ?? true,
              notifyGoogleRequests: data.notifyGoogleRequests ?? true,
              requestedAt: data.requestedAt,
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
              createdAtLabel: ts?.seconds
                ? formatThaiTimestamp(new Date(ts.seconds * 1000))
                : 'ล่าสุด',
            };
          };

          const [pendingSnap, approvedSnap] = await Promise.all([
            getDocs(
              query(
                collection(db, 'users'),
                where('status', '==', 'pending'),
                limit(50)
              )
            ),
            getDocs(
              query(
                collection(db, 'users'),
                where('status', '==', 'approved'),
                limit(50)
              )
            ),
          ]);

          const pending = pendingSnap.docs
            .map(mapUserDoc)
            .filter((u) => !isOwnerEmail(u.email));
          const approved = approvedSnap.docs
            .map(mapUserDoc)
            .filter((u) => !isOwnerEmail(u.email));

          setPendingUsers(pending);
          setApprovedUsers(approved);
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'users');
        }
      } else {
        setAdminAccounts([]);
        setPendingUsers([]);
        setApprovedUsers([]);
      }
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (user) {
        try {
          const loaded = await loadOrCreateProfile(user);
          setProfile(loaded);
          if (loaded.status === 'approved' && loaded.role && loaded.role !== 'pending') {
            if (user.emailVerified && isOwnerEmail(user.email)) {
              setActiveScreen('home');
            }
            await loadPortalData(loaded);
          }
        } catch (err) {
          console.error(err);
          setLoginError('ไม่สามารถโหลดข้อมูลสิทธิ์ผู้บริหารได้ กรุณาลองเข้าสู่ระบบอีกครั้ง');
        }
      } else {
        setProfile(null);
        setApplicants([]);
        setMembers([]);
        setHistoryLogs([]);
        setAdminAccounts([]);
        setPendingUsers([]);
        setApprovedUsers([]);
        setPreviewRole(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadOrCreateProfile, loadPortalData]);

  const handleGoogleLogin = async () => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user.emailVerified && isOwnerEmail(cred.user.email)) {
        setActiveScreen('home');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setLoginError('เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาตรวจสอบสิทธิ์ป๊อปอัปแล้วลองใหม่');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveScreen('home');
    setPreviewRole(null);
    setIsIdleLocked(false);
  };

  // 5-minute Idle Privacy Lock (Exec 10)
  useEffect(() => {
    if (!fbUser || !profile || profile.status !== 'approved' || !profile.role || profile.role === 'pending') {
      setIsIdleLocked(false);
      return;
    }
    const IDLE_LIMIT_MS = 5 * 60 * 1000;
    let timerId: number | null = null;

    const resetTimer = () => {
      if (isIdleLocked) return;
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        setIsIdleLocked(true);
      }, IDLE_LIMIT_MS);
    };

    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'touchstart',
      'scroll',
      'click',
    ];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [fbUser, profile, isIdleLocked]);

  const handleRefresh = async () => {
    if (!fbUser) return;
    const loaded = await loadOrCreateProfile(fbUser);
    setProfile(loaded);
    if (loaded.status === 'approved' && loaded.role && loaded.role !== 'pending') {
      await loadPortalData(loaded);
      showNotice('รีเฟรชข้อมูลล่าสุดจาก Firebase เรียบร้อยแล้ว');
    }
  };

  const actualRole: ActiveRole =
    profile?.role === 'command' || profile?.role === 'operations' || profile?.role === 'directorate'
      ? profile.role
      : 'directorate';

  const effectiveRole: ActiveRole = actualRole === 'command' && previewRole ? previewRole : actualRole;

  useEffect(() => {
    if (activeScreen === 'role-permissions' && effectiveRole !== 'command') {
      setActiveScreen('dashboard');
    }
  }, [activeScreen, effectiveRole]);

  const handleSeedStarterData = async () => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    setSeeding(true);
    try {
      await seedStarterPortalData(fbUser.uid, profile.displayName);
      await loadPortalData(profile);
      showNotice('นำเข้าชุดข้อมูลตัวอย่างเริ่มต้นเรียบร้อยแล้ว');
    } finally {
      setSeeding(false);
    }
  };

  const appendHistory = async (
    robloxName: string,
    action: HistoryAction,
    detail: string
  ) => {
    if (!fbUser || !profile) return;
    if (actualRole !== 'command' && actualRole !== 'operations') return;
    const logId = sanitizeId(`log-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
    try {
      await setDoc(doc(db, 'historyLogs', logId), {
        timestampLabel: formatThaiTimestamp(),
        robloxName: clampStr(robloxName, 80) || 'System',
        action,
        detail: clampStr(detail, 400) || action,
        performedBy: clampStr(profile.displayName, 100),
        performedByRole: actualRole,
        performedByUid: fbUser.uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `historyLogs/${logId}`);
    }
  };

  const handleDecideApplicant = async (
    applicant: ApplicantRecord,
    decision: 'ผ่าน' | 'ไม่ผ่าน',
    options: { initialRank: string; initialAffiliation: string; decisionNote: string }
  ) => {
    if (!fbUser || !profile) return;
    if (actualRole === 'directorate') return;
    const batch = writeBatch(db);
    const appRef = doc(db, 'applicants', applicant.id);
    const updatePayload: Record<string, unknown> = {
      status: decision,
      decisionBy: clampStr(profile.displayName, 100),
      decisionNote: clampStr(options.decisionNote, 300),
      updatedAt: serverTimestamp(),
    };
    if (actualRole === 'command') {
      updatePayload.initialRank = clampStr(options.initialRank, 80);
      updatePayload.initialAffiliation = clampStr(options.initialAffiliation, 120);
    }
    batch.update(appRef, updatePayload);

    // Promote to active members automatically when Command approves
    if (actualRole === 'command' && decision === 'ผ่าน') {
      const memberId = sanitizeId(`mbr-${applicant.id}`);
      const codePrefix = applicant.agency.toLowerCase().includes('police') ? 'RTP' : 'RTN';
      batch.set(doc(db, 'members', memberId), {
        memberCode: `MBR-${codePrefix}-${String(Math.floor(1000 + Math.random() * 9000))}`,
        robloxName: clampStr(applicant.robloxName, 80),
        discordName: clampStr(applicant.discordName, 80),
        robloxProfileUrl: clampStr(applicant.robloxProfileUrl, 300),
        equipment: clampStr(applicant.equipment || 'PC / Microphone', 120),
        agency: clampStr(applicant.agency, 80),
        affiliation: clampStr(options.initialAffiliation || config.affiliations[0] || 'กองเรือยุทธการ', 120),
        rank: clampStr(options.initialRank || config.ranks[0] || 'พลทหารเรือ', 80),
        score: 0,
        status: 'สมาชิกประจำการ',
        sourceApplicantId: applicant.id,
        createdByUid: fbUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const logId = sanitizeId(`log-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
    batch.set(doc(db, 'historyLogs', logId), {
      timestampLabel: formatThaiTimestamp(),
      robloxName: clampStr(applicant.robloxName, 80),
      action: decision === 'ผ่าน' ? 'อนุมัติผู้สมัคร' : 'ไม่อนุมัติ',
      detail:
        decision === 'ผ่าน'
          ? clampStr(`ผ่านการคัดเลือกเข้าสังกัด ${applicant.agency}${options.initialRank ? ` (${options.initialRank})` : ''}`, 400)
          : clampStr(options.decisionNote || `ไม่ผ่านเกณฑ์การคัดเลือก ${applicant.agency}`, 400),
      performedBy: clampStr(profile.displayName, 100),
      performedByRole: actualRole,
      performedByUid: fbUser.uid,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();

      // Clear any client-side Sheets cache before reloading fresh data
      clearSheetsCache();

      // Immediately update UI so decided row leaves the Pending Queue with zero delay
      const updatedApplicants: ApplicantRecord[] = applicants.map((a) =>
        a.id === applicant.id
          ? {
              ...a,
              status: decision,
              decisionBy: clampStr(profile.displayName, 100),
              decisionNote: clampStr(options.decisionNote, 300),
              ...(actualRole === 'command'
                ? {
                    initialRank: clampStr(options.initialRank, 80),
                    initialAffiliation: clampStr(options.initialAffiliation, 120),
                  }
                : {}),
            }
          : a
      );
      setApplicants(updatedApplicants);
      setSelectedApplicant(null);

      showNotice(
        decision === 'ผ่าน'
          ? `อนุมัติผู้สมัคร ${applicant.robloxName} เรียบร้อยแล้ว`
          : `ปฏิเสธผู้สมัคร ${applicant.robloxName} เรียบร้อยแล้ว`
      );

      // Reload fresh data from Google Sheets (Command) and Firestore after cache clear
      if (actualRole === 'command') {
        await handleSyncFromSheets('applicants', {
          silent: true,
          latestApplicants: updatedApplicants,
        });
      } else {
        await loadPortalData(profile);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `applicants/${applicant.id}`);
    }
  };

  const handleCreateApplicant = async (payload: {
    robloxName: string;
    discordName: string;
    robloxProfileUrl: string;
    agency: string;
    equipment: string;
    initialRank: string;
    initialAffiliation: string;
  }) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    const code = `APP-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const docId = sanitizeId(code.toLowerCase());
    try {
      await setDoc(doc(db, 'applicants', docId), {
        applicantCode: code,
        timestampLabel: formatIsoShortTimestamp(),
        robloxName: clampStr(payload.robloxName, 80),
        discordName: clampStr(payload.discordName, 80),
        robloxProfileUrl: clampStr(payload.robloxProfileUrl, 300),
        agency: clampStr(payload.agency, 80),
        equipment: clampStr(payload.equipment, 120),
        status: 'รอตรวจสอบ',
        initialRank: clampStr(payload.initialRank, 80),
        initialAffiliation: clampStr(payload.initialAffiliation, 120),
        decisionBy: '',
        decisionNote: '',
        createdByUid: fbUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await loadPortalData(profile);
      showNotice(`เพิ่มใบสมัคร ${code} เรียบร้อยแล้ว`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `applicants/${docId}`);
    }
  };

  const handleCreateMember = async (payload: {
    robloxName: string;
    discordName: string;
    robloxProfileUrl: string;
    equipment: string;
    agency: string;
    affiliation: string;
    rank: string;
    score: number;
  }) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    const prefix = payload.agency.toLowerCase().includes('police') ? 'RTP' : 'RTN';
    const memberCode = `MBR-${prefix}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const docId = sanitizeId(memberCode.toLowerCase());
    try {
      await setDoc(doc(db, 'members', docId), {
        memberCode,
        robloxName: clampStr(payload.robloxName, 80),
        discordName: clampStr(payload.discordName, 80),
        robloxProfileUrl: clampStr(payload.robloxProfileUrl, 300),
        equipment: clampStr(payload.equipment, 120),
        agency: clampStr(payload.agency, 80),
        affiliation: clampStr(payload.affiliation, 120),
        rank: clampStr(payload.rank, 80),
        score: Math.max(0, Math.min(100000, Number(payload.score) || 0)),
        status: 'สมาชิกประจำการ',
        createdByUid: fbUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await appendHistory(
        payload.robloxName,
        'แก้ไขข้อมูลสมาชิก',
        `เพิ่มสมาชิกใหม่ ${payload.rank} · ${payload.affiliation}`
      );
      await loadPortalData(profile);
      showNotice(`เพิ่มสมาชิก ${payload.robloxName} เรียบร้อยแล้ว`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `members/${docId}`);
    }
  };

  const handleSaveMember = async (
    member: MemberRecord,
    updates: {
      robloxName: string;
      discordName: string;
      robloxProfileUrl: string;
      equipment: string;
      agency: string;
      affiliation: string;
      rank: string;
      score: number;
      status: MemberStatus;
    }
  ) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    try {
      await updateDoc(doc(db, 'members', member.id), {
        robloxName: clampStr(updates.robloxName, 80),
        discordName: clampStr(updates.discordName, 80),
        robloxProfileUrl: clampStr(updates.robloxProfileUrl, 300),
        equipment: clampStr(updates.equipment, 120),
        agency: clampStr(updates.agency, 80),
        affiliation: clampStr(updates.affiliation, 120),
        rank: clampStr(updates.rank, 80),
        score: Math.max(0, Math.min(100000, Number(updates.score) || 0)),
        status: updates.status,
        updatedAt: serverTimestamp(),
      });

      const action: HistoryAction =
        updates.rank !== member.rank
          ? 'ปรับขั้น / เลื่อนยศ'
          : updates.score !== member.score
          ? 'อัปเดตคะแนน'
          : 'แก้ไขข้อมูลสมาชิก';
      const detail =
        updates.rank !== member.rank
          ? `ปรับขั้นจาก ${member.rank} เป็น ${updates.rank} (${updates.affiliation})`
          : updates.score !== member.score
          ? `ปรับคะแนนปฏิบัติหน้าที่จาก ${member.score} เป็น ${updates.score} pts`
          : `แก้ไขข้อมูลสมาชิก ${updates.robloxName} (${updates.affiliation})`;

      await appendHistory(updates.robloxName, action, detail);
      await loadPortalData(profile);
      showNotice(`บันทึกข้อมูล ${updates.robloxName} เรียบร้อยแล้ว`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `members/${member.id}`);
    }
  };

  const handleDeleteMember = async (member: MemberRecord) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    try {
      await deleteDoc(doc(db, 'members', member.id));
      await appendHistory(member.robloxName, 'ลบสมาชิก', `ลบข้อมูลสมาชิก ${member.memberCode} ออกจากฐานข้อมูล`);
      setSelectedMember(null);
      if (activeScreen === 'member-detail') setActiveScreen('members');
      await loadPortalData(profile);
      showNotice(`ลบสมาชิก ${member.robloxName} เรียบร้อยแล้ว`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `members/${member.id}`);
    }
  };

  const handleApproveGoogleUser = async (user: ExecUser, role: ActiveRole) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    if (isOwnerEmail(user.email) && role !== 'command') {
      showNotice('ไม่สามารถลดระดับสิทธิ์ของบัญชีเจ้าของระบบ (Owner) ได้');
      return;
    }
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        role,
        status: 'approved',
        updatedAt: serverTimestamp(),
      });
      // Immediately move user from Section 1 (Pending) to Section 2 (Active)
      setPendingUsers((prev) => prev.filter((u) => u.uid !== user.uid));
      setApprovedUsers((prev) => {
        const moved: ExecUser = { ...user, role, status: 'approved' };
        return [moved, ...prev.filter((u) => u.uid !== user.uid)];
      });
      await appendHistory(
        user.displayName,
        'อนุมัติบัญชี Google',
        `อนุมัติบัญชี ${user.email} พร้อมกำหนดระดับสิทธิ์ ${role}`
      );
      await loadPortalData(profile);
      showNotice(`อนุมัติบัญชี ${user.displayName} เป็นระดับ ${role} เรียบร้อยแล้ว`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleRejectGoogleUser = async (user: ExecUser) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    if (isOwnerEmail(user.email)) {
      showNotice('ไม่สามารถปฏิเสธหรือระงับบัญชีเจ้าของระบบ (Owner) ได้');
      return;
    }
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
      setPendingUsers((prev) => prev.filter((u) => u.uid !== user.uid));
      setApprovedUsers((prev) => prev.filter((u) => u.uid !== user.uid));
      await appendHistory(
        user.displayName,
        'ปฏิเสธบัญชี Google',
        `ปฏิเสธคำขอเข้าใช้งานของ ${user.email}`
      );
      await loadPortalData(profile);
      showNotice(`ปฏิเสธคำขอของ ${user.displayName} เรียบร้อยแล้ว`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleUpdateApprovedUserRole = async (user: ExecUser, role: ActiveRole) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    if (isOwnerEmail(user.email)) {
      showNotice('ไม่สามารถแก้ไขระดับสิทธิ์ของบัญชีเจ้าของระบบ (Owner) ได้');
      return;
    }
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        role,
        updatedAt: serverTimestamp(),
      });
      setApprovedUsers((prev) =>
        prev.map((u) => (u.uid === user.uid ? { ...u, role } : u))
      );
      await appendHistory(
        user.displayName,
        'อัปเดตการตั้งค่า',
        `เปลี่ยนระดับสิทธิ์ของ ${user.email} เป็น ${role}`
      );
      showNotice(`อัปเดตระดับสิทธิ์ของ ${user.displayName} เรียบร้อยแล้ว`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleRevokeApprovedUser = async (user: ExecUser) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    if (isOwnerEmail(user.email)) {
      showNotice('ไม่สามารถระงับหรือลบบัญชีเจ้าของระบบ (Owner) ได้');
      return;
    }
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
      setApprovedUsers((prev) => prev.filter((u) => u.uid !== user.uid));
      await appendHistory(
        user.displayName,
        'ปฏิเสธบัญชี Google',
        `ระงับสิทธิ์การใช้งานของ ${user.email}`
      );
      showNotice(`ระงับสิทธิ์ของ ${user.displayName} เรียบร้อยแล้ว`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleCreateAdminAccount = async (payload: {
    username: string;
    displayName: string;
    email: string;
    role: ActiveRole;
  }) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    if (isOwnerEmail(payload.email)) {
      showNotice('บัญชีเจ้าของระบบ (Owner) ถูกกำหนดไว้ถาวรในระบบแล้ว');
      return;
    }
    const id = sanitizeId(payload.username.toLowerCase());
    try {
      await setDoc(doc(db, 'adminAccounts', id), {
        username: clampStr(payload.username, 60),
        displayName: clampStr(payload.displayName, 100),
        email: clampStr(payload.email, 160),
        role: payload.role,
        status: 'active',
        createdByUid: fbUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await appendHistory(
        payload.displayName,
        'อัปเดตการตั้งค่า',
        `เพิ่มบัญชีผู้บริหาร ${payload.username} (${payload.role})`
      );
      await loadPortalData(profile);
      showNotice(`เพิ่มบัญชีผู้บริหาร ${payload.displayName} เรียบร้อยแล้ว`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `adminAccounts/${id}`);
    }
  };

  const handleUpdateAdminRole = async (account: AdminAccount, role: ActiveRole) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    if (isOwnerEmail(account.email)) {
      showNotice('ไม่สามารถแก้ไขระดับสิทธิ์ของบัญชีเจ้าของระบบ (Owner) ได้');
      return;
    }
    try {
      await updateDoc(doc(db, 'adminAccounts', account.id), {
        role,
        updatedAt: serverTimestamp(),
      });
      await appendHistory(
        account.displayName,
        'อัปเดตการตั้งค่า',
        `เปลี่ยนระดับสิทธิ์ของ ${account.username} เป็น ${role}`
      );
      await loadPortalData(profile);
      showNotice(`อัปเดตสิทธิ์ของ ${account.displayName} เรียบร้อยแล้ว`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `adminAccounts/${account.id}`);
    }
  };

  const handleDeleteAdminAccount = async (account: AdminAccount) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    if (isOwnerEmail(account.email)) {
      showNotice('ไม่สามารถลบบัญชีเจ้าของระบบ (Owner) ได้');
      return;
    }
    try {
      await deleteDoc(doc(db, 'adminAccounts', account.id));
      await appendHistory(
        account.displayName,
        'อัปเดตการตั้งค่า',
        `ลบบัญชีผู้บริหาร ${account.username}`
      );
      await loadPortalData(profile);
      showNotice(`ลบบัญชี ${account.displayName} เรียบร้อยแล้ว`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `adminAccounts/${account.id}`);
    }
  };

  const handleUpdateConfigTags = async (
    field: 'agencies' | 'ranks' | 'affiliations' | 'statuses',
    values: string[]
  ) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    const bounded = values.map((v) => v.trim().slice(0, 120)).filter(Boolean);
    const nextConfig: SystemConfigRecord = {
      ...config,
      [field]: bounded,
      updatedByUid: fbUser.uid,
    };
    try {
      await setDoc(doc(db, 'systemConfig', 'portal'), {
        agencies: nextConfig.agencies.slice(0, 30),
        ranks: nextConfig.ranks.slice(0, 50),
        affiliations: nextConfig.affiliations.slice(0, 40),
        statuses: nextConfig.statuses.slice(0, 20),
        sheetsConnected: nextConfig.sheetsConnected,
        sheetsUrl: clampStr(nextConfig.sheetsUrl, 300),
        updatedByUid: fbUser.uid,
        updatedAt: serverTimestamp(),
      });
      setConfig(nextConfig);
      showNotice('อัปเดตค่าตั้งต้นระบบเรียบร้อยแล้ว');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'systemConfig/portal');
    }
  };

  const handleSaveSheetsUrl = async (rawUrlOrId: string) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    const normalized = normalizeAppsScriptUrl(rawUrlOrId);
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_\-]+\/exec$/i.test(normalized)) {
      showNotice(
        'รูปแบบ URL หรือ Deployment ID ไม่ถูกต้อง (ต้องเป็น https://script.google.com/macros/s/.../exec หรือ Deployment ID)',
        'error'
      );
      return;
    }
    const nextConfig: SystemConfigRecord = {
      ...config,
      sheetsConnected: true,
      sheetsUrl: normalized,
      updatedByUid: fbUser.uid,
    };
    try {
      await setDoc(doc(db, 'systemConfig', 'portal'), {
        agencies: nextConfig.agencies.slice(0, 30),
        ranks: nextConfig.ranks.slice(0, 50),
        affiliations: nextConfig.affiliations.slice(0, 40),
        statuses: nextConfig.statuses.slice(0, 20),
        sheetsConnected: true,
        sheetsUrl: clampStr(normalized, 300),
        updatedByUid: fbUser.uid,
        updatedAt: serverTimestamp(),
      });
      setConfig(nextConfig);
      await appendHistory(
        'Google Sheets',
        'อัปเดตการตั้งค่า',
        'อัปเดต Apps Script Web App URL สำหรับซิงก์ใบสมัคร'
      );
      showNotice('บันทึก Google Apps Script Web App URL เรียบร้อยแล้ว');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'systemConfig/portal');
    }
  };

  const clearSheetsCache = () => {
    try {
      const keysToClear = ['sheets_cache', 'sheets_applicants_cache', 'rtn_rtp_sheets_cache'];
      keysToClear.forEach((k) => {
        window.localStorage.removeItem(k);
        window.sessionStorage.removeItem(k);
      });
    } catch {
      // ignore storage access issues
    }
  };

  const handleSyncFromSheets = async (
    mode: 'applicants' | 'organize' = 'organize',
    options?: { silent?: boolean; latestApplicants?: ApplicantRecord[] }
  ) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    const endpoint = normalizeAppsScriptUrl(config.sheetsUrl || DEFAULT_APPS_SCRIPT_URL);
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_\-]+\/exec$/i.test(endpoint)) {
      if (!options?.silent) {
        showNotice('กรุณาตั้งค่า Google Apps Script Web App URL ที่หน้าตั้งค่าระบบก่อน', 'error');
      }
      return;
    }

    clearSheetsCache();
    setSyncingSheets(true);
    try {
      const res = await fetch(`${endpoint}?action=${mode}&_ts=${Date.now()}`, {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const text = await res.text();
      let payload: {
        status?: string;
        message?: string;
        data?: {
          groups?: Record<string, Array<Record<string, unknown>>>;
        };
      };
      try {
        payload = JSON.parse(text);
      } catch {
        throw new Error('non-json');
      }
      if (payload.status !== 'ok' || !payload.data?.groups) {
        throw new Error(payload.message || 'ข้อมูลตอบกลับไม่ตรงรูปแบบ');
      }

      const rawGroups = payload.data.groups;
      const incoming = [
        ...(Array.isArray(rawGroups.pending) ? rawGroups.pending : []),
        ...(Array.isArray(rawGroups.inProgress) ? rawGroups.inProgress : []),
        ...(Array.isArray(rawGroups.approved) ? rawGroups.approved : []),
        ...(Array.isArray(rawGroups.rejected) ? rawGroups.rejected : []),
        ...(Array.isArray(rawGroups.cancelled) ? rawGroups.cancelled : []),
      ];

      const sourceList = options?.latestApplicants ?? applicants;
      const existingByCode = new Map<string, ApplicantRecord>();
      sourceList.forEach((a) => {
        if (a.applicantCode) existingByCode.set(a.applicantCode.toUpperCase(), a);
      });

      let createdCount = 0;
      let updatedCount = 0;
      let batch = writeBatch(db);
      let opCount = 0;

      const commitIfNeeded = async (force = false) => {
        if (opCount === 0) return;
        if (force || opCount >= 400) {
          await batch.commit();
          batch = writeBatch(db);
          opCount = 0;
        }
      };

      for (const item of incoming) {
        const rawCode = String(item.applicantId || '').trim();
        const safeCode = rawCode.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 40);
        const robloxName = clampStr(String(item.robloxName || ''), 80);
        const discordName = clampStr(String(item.discordName || ''), 80);
        if (!safeCode || safeCode.length < 2 || !robloxName || !discordName) continue;

        const agency = clampStr(String(item.organization || config.agencies[0] || 'Royal Thai Navy'), 80);
        const equipment = clampStr(String(item.equipment || ''), 120);
        const robloxProfileUrl = clampStr(String(item.robloxProfile || ''), 300);
        const timestampLabel = clampStr(String(item.timestamp || formatIsoShortTimestamp()), 40);
        const incomingStatus: ApplicantStatus = normalizeApplicantStatus(String(item.status ?? ''));

        const existing = existingByCode.get(safeCode.toUpperCase());
        if (existing) {
          // Never let a stale pending row from Sheets revert a finalized decision in Firestore
          const nextStatus: ApplicantStatus =
            !isPendingApplicantStatus(existing.status) && isPendingApplicantStatus(incomingStatus)
              ? normalizeApplicantStatus(existing.status)
              : incomingStatus;
          batch.update(doc(db, 'applicants', existing.id), {
            robloxName,
            discordName,
            robloxProfileUrl,
            agency,
            equipment,
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
          updatedCount += 1;
        } else {
          const docId = sanitizeId(safeCode.toLowerCase());
          batch.set(doc(db, 'applicants', docId), {
            applicantCode: safeCode,
            timestampLabel,
            robloxName,
            discordName,
            robloxProfileUrl,
            agency,
            equipment,
            status: incomingStatus,
            initialRank: '',
            initialAffiliation: '',
            decisionBy: '',
            decisionNote: '',
            createdByUid: fbUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          createdCount += 1;
        }
        opCount += 1;
        await commitIfNeeded(false);
      }

      await commitIfNeeded(true);
      await loadPortalData(profile);
      if (!options?.silent) {
        showNotice(`ซิงก์ข้อมูลจาก Google Sheets สำเร็จ (เพิ่มใหม่ ${createdCount}, อัปเดต ${updatedCount})`);
      }
    } catch (err) {
      await loadPortalData(profile);
      if (!options?.silent) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg === 'non-json') {
          showNotice(
            'ได้รับข้อมูลไม่ใช่ JSON — กรุณาตรวจสอบว่า Deploy Code.gs ล่าสุดเป็น Web App โดยตั้งสิทธิ์ Who has access: Anyone',
            'error'
          );
        } else {
          showNotice(
            `เชื่อมต่อ Google Sheets ไม่สำเร็จ (${msg}) — กรุณาตรวจสอบสิทธิ์ Web App (Anyone) และ Deployment ID`,
            'error'
          );
        }
      }
    } finally {
      setSyncingSheets(false);
    }
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    initials: string;
    photoURL: string;
    robloxName: string;
    discordName: string;
    agency: string;
    notifyNewApplicants: boolean;
    notifyGoogleRequests: boolean;
  }) => {
    if (!fbUser || !profile) return;
    try {
      await updateDoc(doc(db, 'users', fbUser.uid), {
        displayName: clampStr(updates.displayName, 100),
        initials: clampStr(updates.initials, 8),
        photoURL: clampStr(updates.photoURL, 600),
        robloxName: clampStr(updates.robloxName, 80),
        discordName: clampStr(updates.discordName, 80),
        agency: clampStr(updates.agency, 80),
        notifyNewApplicants: updates.notifyNewApplicants,
        notifyGoogleRequests: updates.notifyGoogleRequests,
        updatedAt: serverTimestamp(),
      });
      setProfile({
        ...profile,
        ...updates,
      });
      setApprovedUsers((prev) =>
        prev.map((u) => (u.uid === fbUser.uid ? { ...u, ...updates } : u))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${fbUser.uid}`);
    }
  };

  const handleSaveRolePermissions = async (nextPerms: RolePermissionsConfig) => {
    if (!fbUser || !profile || actualRole !== 'command') return;
    const payload = {
      command: { ...DEFAULT_ROLE_PERMISSIONS.command },
      operations: { ...nextPerms.operations, manageSystemSettings: false },
      directorate: { ...nextPerms.directorate, manageSystemSettings: false },
      updatedByUid: fbUser.uid,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'rolePermissions', 'matrix'), payload);
      setRolePermissions({
        command: payload.command,
        operations: payload.operations,
        directorate: payload.directorate,
        updatedByUid: fbUser.uid,
      });
      await appendHistory(
        'Role Permissions',
        'อัปเดตการตั้งค่า',
        'บันทึกการกำหนดสิทธิ์การใช้งานรายฟังก์ชันของทั้ง 3 ระดับ'
      );
      await loadPortalData(profile);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'rolePermissions/matrix');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen mesh-bg text-on-surface flex items-center justify-center p-6">
        <div className="glass-panel rounded-2xl px-8 py-6 flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-accent-cyan border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-on-surface-variant">กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...</p>
        </div>
      </div>
    );
  }

  if (!fbUser || !profile) {
    return (
      <LoginScreen
        onGoogleLogin={handleGoogleLogin}
        loading={loginLoading}
        error={loginError}
      />
    );
  }

  if (profile.status !== 'approved' || !profile.role || profile.role === 'pending') {
    return (
      <PendingApprovalScreen
        profile={profile}
        onRefreshStatus={handleRefresh}
        onSignOut={handleSignOut}
      />
    );
  }

  const pendingApplicantsCount = applicants.filter((a) => isPendingApplicantStatus(a.status)).length;

  const screenMeta: Record<
    ScreenId,
    { title: string; badge: { label: string; className: string }; maxWidth?: string }
  > = {
    home: {
      title: 'หน้าแรก · ศูนย์รวมเมนู (Home)',
      badge: { label: 'Executive Hub', className: 'bg-primary-container text-on-primary-container' },
    },
    dashboard: {
      title: 'ภาพรวมผู้บริหาร (Dashboard)',
      badge: { label: 'Sheets + Firebase', className: 'bg-status-progress-bg text-on-status-progress' },
    },
    applicants: {
      title: 'คิวผู้สมัคร (Applicants)',
      badge: { label: 'Google Sheets', className: 'bg-status-approved-bg text-on-status-approved' },
    },
    members: {
      title: 'ฐานข้อมูลสมาชิก (Members)',
      badge: { label: 'Firebase', className: 'bg-status-pending-bg text-on-status-pending' },
    },
    'member-detail': {
      title: 'รายละเอียดสมาชิก (Member Details)',
      badge: { label: 'Firebase', className: 'bg-status-pending-bg text-on-status-pending' },
    },
    history: {
      title: 'ประวัติการดำเนินการ (History Log)',
      badge: { label: 'Firebase', className: 'bg-status-pending-bg text-on-status-pending' },
    },
    'official-report': {
      title: 'ส่วนเอกสารราชการ (Official Documents)',
      badge: { label: 'ฟอนต์สารบรรณ · Sarabun', className: 'bg-primary-container text-on-primary-container' },
      maxWidth: 'max-w-6xl',
    },
    settings: {
      title: 'ตั้งค่าระบบ (Settings)',
      badge: { label: 'Command Only', className: 'bg-primary-container text-on-primary-container' },
    },
    'role-permissions': {
      title: 'กำหนดสิทธิ์แต่ละระดับ (Role Permissions)',
      badge: { label: 'Command Only', className: 'bg-primary-container text-on-primary-container' },
    },
    profile: {
      title: 'ตั้งค่าโปรไฟล์ส่วนตัว (Profile Settings)',
      badge: { label: 'ทุกสิทธิ์ใช้งานได้', className: 'bg-status-progress-bg text-on-status-progress' },
      maxWidth: 'max-w-5xl',
    },
    'access-matrix': {
      title: 'ตารางสิทธิ์การใช้งาน (Access Control Matrix)',
      badge: { label: 'RBAC · 3 Tiers', className: 'bg-status-progress-bg text-on-status-progress' },
    },
  };

  const currentMeta = screenMeta[activeScreen];

  return (
    <>
    <AppShell
      activeScreen={activeScreen}
      onNavigate={setActiveScreen}
      title={currentMeta.title}
      headerBadge={currentMeta.badge}
      showBackToMembers={activeScreen === 'member-detail'}
      profile={profile}
      effectiveRole={effectiveRole}
      onRefresh={handleRefresh}
      refreshing={dataLoading}
      onSignOut={handleSignOut}
      onLockNow={() => setIsIdleLocked(true)}
      maxWidthClass={currentMeta.maxWidth}
      pendingApplicantsCount={pendingApplicantsCount}
      pendingGoogleCount={pendingUsers.length}
    >
      {bannerMsg && (
        <div
          className={`glass-panel rounded-2xl px-4 py-3 flex items-center justify-between gap-3 border ${
            bannerMsg.tone === 'error'
              ? 'border-on-status-rejected/40 bg-status-rejected-bg/85 text-on-status-rejected'
              : 'border-on-status-approved/40 bg-status-approved-bg/80 text-on-status-approved'
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-medium">
            {bannerMsg.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{bannerMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="hover:opacity-80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeScreen === 'home' && (
        <HomeScreen
          profile={profile}
          effectiveRole={effectiveRole}
          pendingApplicantsCount={pendingApplicantsCount}
          totalMembersCount={members.length}
          historyCount={historyLogs.length}
          pendingGoogleCount={pendingUsers.length}
          onNavigate={setActiveScreen}
          onLockNow={() => setIsIdleLocked(true)}
        />
      )}

      {activeScreen === 'dashboard' && (
        <DashboardScreen
          applicants={applicants}
          members={members}
          effectiveRole={effectiveRole}
          loading={dataLoading}
          onViewAllApplicants={() => setActiveScreen('applicants')}
          onInspectApplicant={(app) => {
            setSelectedApplicant(app);
            setActiveScreen('applicants');
          }}
          onSeedStarterData={handleSeedStarterData}
          seeding={seeding}
        />
      )}

      {activeScreen === 'applicants' && (
        <ApplicantsScreen
          applicants={applicants}
          config={config}
          effectiveRole={effectiveRole}
          loading={dataLoading}
          selectedApplicant={selectedApplicant}
          onSelectApplicant={setSelectedApplicant}
          onDecideApplicant={handleDecideApplicant}
          onCreateApplicant={handleCreateApplicant}
          onSyncFromSheets={() => handleSyncFromSheets('organize')}
          syncingSheets={syncingSheets}
        />
      )}

      {activeScreen === 'members' && (
        <MembersScreen
          members={members}
          config={config}
          effectiveRole={effectiveRole}
          loading={dataLoading}
          onOpenMember={(m) => {
            setSelectedMember(m);
            setActiveScreen('member-detail');
          }}
          onDeleteMember={handleDeleteMember}
          onCreateMember={handleCreateMember}
        />
      )}

      {activeScreen === 'member-detail' && selectedMember && (
        <MemberDetailScreen
          member={selectedMember}
          config={config}
          effectiveRole={effectiveRole}
          onSave={handleSaveMember}
          onDelete={handleDeleteMember}
        />
      )}

      {activeScreen === 'history' && (
        <HistoryLogScreen logs={historyLogs} loading={dataLoading} />
      )}

      {activeScreen === 'official-report' && (
        <OfficialReportScreen
          members={members}
          agencies={config.agencies}
          profile={profile}
          effectiveRole={effectiveRole}
        />
      )}

      {activeScreen === 'settings' && (
        <SettingsScreen
          effectiveRole={effectiveRole}
          pendingUsers={pendingUsers}
          approvedUsers={approvedUsers}
          adminAccounts={adminAccounts}
          config={config}
          onApproveGoogleUser={handleApproveGoogleUser}
          onRejectGoogleUser={handleRejectGoogleUser}
          onUpdateApprovedUserRole={handleUpdateApprovedUserRole}
          onRevokeApprovedUser={handleRevokeApprovedUser}
          onCreateAdminAccount={handleCreateAdminAccount}
          onUpdateAdminRole={handleUpdateAdminRole}
          onDeleteAdminAccount={handleDeleteAdminAccount}
          onUpdateConfigTags={handleUpdateConfigTags}
          onSaveSheetsUrl={handleSaveSheetsUrl}
          onSyncFromSheets={handleSyncFromSheets}
          syncingSheets={syncingSheets}
          onNavigate={setActiveScreen}
          onNotify={showNotice}
        />
      )}

      {activeScreen === 'role-permissions' && (
        <RolePermissionsScreen
          effectiveRole={effectiveRole}
          permissions={rolePermissions}
          onSavePermissions={handleSaveRolePermissions}
        />
      )}

      {activeScreen === 'profile' && (
        <ProfileSettingsScreen
          profile={profile}
          effectiveRole={effectiveRole}
          config={config}
          onSaveProfile={handleSaveProfile}
        />
      )}

      {activeScreen === 'access-matrix' && (
        <AccessMatrixScreen
          actualRole={actualRole}
          previewRole={previewRole}
          onChangePreviewRole={setPreviewRole}
        />
      )}
    </AppShell>
    {isIdleLocked && (
      <IdlePrivacyLock
        onContinue={() => setIsIdleLocked(false)}
        onSignOut={handleSignOut}
      />
    )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalApp />
    </ErrorBoundary>
  );
}
