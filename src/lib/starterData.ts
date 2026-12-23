import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { DEFAULT_CONFIG } from '../types/portal';

/**
 * Explicitly triggered by a Command executive (never on mount).
 * Seeds a compact starter dataset (<= 10 docs total per batch) matching the Stitch designs.
 */
export async function seedStarterPortalData(actorUid: string, actorName: string): Promise<void> {
  const path = 'applicants';
  try {
    const existingSnap = await getDocs(query(collection(db, 'applicants'), limit(1)));
    const batch = writeBatch(db);

    // Ensure portal systemConfig exists
    batch.set(
      doc(db, 'systemConfig', 'portal'),
      {
        ...DEFAULT_CONFIG,
        updatedByUid: actorUid,
        updatedAt: serverTimestamp(),
      },
      { merge: false }
    );

    if (existingSnap.empty) {
      const applicants = [
        {
          id: 'app-2026-0184',
          applicantCode: 'APP-2026-0184',
          timestampLabel: '2026-12-23 11:48',
          robloxName: 'Nattapong_RTN',
          discordName: 'nattapong#4092',
          robloxProfileUrl: 'https://www.roblox.com/users/5912041/profile',
          agency: 'Royal Thai Navy',
          equipment: 'PC (RTX 4060 / 144Hz)',
          status: 'รอตรวจสอบ',
          initialRank: 'พลทหารเรือ',
          initialAffiliation: 'กองเรือยุทธการ',
          decisionBy: '',
          decisionNote: '',
        },
        {
          id: 'app-2026-0183',
          applicantCode: 'APP-2026-0183',
          timestampLabel: '2026-12-23 11:15',
          robloxName: 'Kittisak_RTP',
          discordName: 'kittisak.dev',
          robloxProfileUrl: 'https://www.roblox.com/users/6188240/profile',
          agency: 'Royal Thai Police',
          equipment: 'PC / Microphone',
          status: 'กำลังดำเนินการ',
          initialRank: 'ร.ต.ต.',
          initialAffiliation: 'กองบัญชาการตำรวจนครบาล',
          decisionBy: '',
          decisionNote: 'รอสอบสัมภาษณ์รอบเย็น',
        },
        {
          id: 'app-2026-0182',
          applicantCode: 'APP-2026-0182',
          timestampLabel: '2026-12-23 10:30',
          robloxName: 'Pongsakorn_Navy',
          discordName: 'pong_sakorn',
          robloxProfileUrl: 'https://www.roblox.com/users/7293011/profile',
          agency: 'Royal Thai Navy',
          equipment: 'PC / Headset',
          status: 'ผ่าน',
          initialRank: 'จ่าตรี',
          initialAffiliation: 'หน่วยบัญชาการนาวิกโยธิน',
          decisionBy: actorName.slice(0, 100),
          decisionNote: 'คุณสมบัติครบถ้วน',
        },
      ];

      for (const item of applicants) {
        const { id, ...fields } = item;
        batch.set(doc(db, 'applicants', id), {
          ...fields,
          createdByUid: actorUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const membersSnap = await getDocs(query(collection(db, 'members'), limit(1)));
    if (membersSnap.empty) {
      const members = [
        {
          id: 'mbr-rtn-0042',
          memberCode: 'MBR-RTN-0042',
          robloxName: 'Somchai_RTN',
          discordName: 'somchai_navy',
          robloxProfileUrl: 'https://www.roblox.com/users/4829103/profile',
          equipment: 'PC / Microphone',
          agency: 'Royal Thai Navy',
          affiliation: 'กองเรือยุทธการ',
          rank: 'เรือตรี',
          score: 940,
          status: 'สมาชิกประจำการ',
        },
        {
          id: 'mbr-rtp-0019',
          memberCode: 'MBR-RTP-0019',
          robloxName: 'Aekachai_RTP',
          discordName: 'aek.police',
          robloxProfileUrl: 'https://www.roblox.com/users/3712048/profile',
          equipment: 'PC / Microphone',
          agency: 'Royal Thai Police',
          affiliation: 'กองบัญชาการตำรวจนครบาล',
          rank: 'ร.ต.ต.',
          score: 885,
          status: 'สมาชิกประจำการ',
        },
      ];

      for (const item of members) {
        const { id, ...fields } = item;
        batch.set(doc(db, 'members', id), {
          ...fields,
          createdByUid: actorUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const adminsSnap = await getDocs(query(collection(db, 'adminAccounts'), limit(1)));
    if (adminsSnap.empty) {
      const admins = [
        {
          id: 'adm-thanakorn',
          username: 'adm_thanakorn',
          displayName: 'พล.ร.ต. ธนกร',
          email: 'thanakorn.rtn@gmail.com',
          role: 'command',
          status: 'active',
        },
        {
          id: 'ops-phakin',
          username: 'ops_phakin',
          displayName: 'น.อ. ภาคิน',
          email: 'phakin.ops@gmail.com',
          role: 'operations',
          status: 'active',
        },
        {
          id: 'dir-supachai',
          username: 'dir_supachai',
          displayName: 'พล.ต.ต. ศุภชัย',
          email: 'supachai.dir@gmail.com',
          role: 'directorate',
          status: 'active',
        },
      ];
      for (const item of admins) {
        const { id, ...fields } = item;
        batch.set(doc(db, 'adminAccounts', id), {
          ...fields,
          createdByUid: actorUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const historySnap = await getDocs(query(collection(db, 'historyLogs'), limit(1)));
    if (historySnap.empty) {
      batch.set(doc(db, 'historyLogs', 'log-init-001'), {
        timestampLabel: '23/12/2026 12:42',
        robloxName: 'Somchai_RTN',
        action: 'ปรับขั้น / เลื่อนยศ',
        detail: 'เลื่อนยศจาก จ่าเอก เป็น เรือตรี (กองเรือยุทธการ)',
        performedBy: actorName.slice(0, 100),
        performedByRole: 'command',
        performedByUid: actorUid,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'historyLogs', 'log-init-002'), {
        timestampLabel: '23/12/2026 11:15',
        robloxName: 'Pongsakorn_Navy',
        action: 'อนุมัติผู้สมัคร',
        detail: 'ผ่านการคัดเลือกเข้าสังกัด Royal Thai Navy',
        performedBy: actorName.slice(0, 100),
        performedByRole: 'command',
        performedByUid: actorUid,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
