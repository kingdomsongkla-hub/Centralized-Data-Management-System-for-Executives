import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  MessageSquare,
  Search,
} from 'lucide-react';
import { getInitials } from '../types/portal';

interface DiscordLinkData {
  discordHandle: string;
  discordUserId: string;
  linked: boolean;
}

interface DiscordLinkCardProps {
  entityKey: string;
  displayName: string;
  discordName: string;
  agency: string;
  readOnly?: boolean;
  compact?: boolean;
}

const STORAGE_KEY = 'rtn_rtp_discord_links_v1';

function readAllLinks(): Record<string, DiscordLinkData> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, DiscordLinkData>) : {};
  } catch {
    return {};
  }
}

function saveLinkEntry(key: string, data: DiscordLinkData) {
  try {
    const all = readAllLinks();
    all[key] = data;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
}

export function DiscordLinkCard({
  entityKey,
  displayName,
  discordName,
  agency,
  readOnly = false,
  compact = false,
}: DiscordLinkCardProps) {
  const [linkState, setLinkState] = useState<'found' | 'not-found'>('found');
  const [discordUserId, setDiscordUserId] = useState('');
  const [discordHandle, setDiscordHandle] = useState(discordName);
  const [lookupInput, setLookupInput] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const saved = readAllLinks()[entityKey];
    if (saved) {
      setLinkState(saved.linked ? 'found' : 'not-found');
      setDiscordUserId(saved.discordUserId || '');
      setDiscordHandle(saved.discordHandle || discordName);
    } else {
      setLinkState('found');
      setDiscordUserId('');
      setDiscordHandle(discordName);
    }
    setLookupInput('');
    setCopied(false);
  }, [entityKey, discordName]);

  const handleSetTab = (next: 'found' | 'not-found') => {
    setLinkState(next);
    saveLinkEntry(entityKey, {
      discordHandle,
      discordUserId,
      linked: next === 'found',
    });
  };

  const handleRelink = () => {
    if (readOnly) return;
    const trimmed = lookupInput.trim();
    if (!trimmed) {
      handleSetTab('found');
      return;
    }
    const isNumericId = /^\d{15,22}$/.test(trimmed);
    const nextHandle = isNumericId ? discordHandle : trimmed.replace(/^@/, '');
    const nextId = isNumericId ? trimmed : discordUserId;
    setDiscordHandle(nextHandle);
    setDiscordUserId(nextId);
    setLinkState('found');
    setLookupInput('');
    saveLinkEntry(entityKey, {
      discordHandle: nextHandle,
      discordUserId: nextId,
      linked: true,
    });
  };

  const handleCopy = async () => {
    const valueToCopy = discordUserId || discordHandle;
    if (!valueToCopy) return;
    try {
      await navigator.clipboard.writeText(valueToCopy);
    } catch {
      // ignore clipboard restrictions
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      aria-label="สถานะการเชื่อมโยง Discord"
      className={`glass-pill rounded-2xl ${
        compact ? 'p-4' : 'p-4 sm:p-5'
      } flex flex-col gap-3 border border-outline-variant/70`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-on-surface">
            สถานะการเชื่อมโยง Discord
          </h3>
          <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold whitespace-nowrap">
            {agency}
          </span>
        </div>

        <div className="inline-flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => handleSetTab('found')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
              linkState === 'found'
                ? 'bg-primary text-on-primary'
                : 'glass-pill text-on-surface-variant hover:text-on-surface'
            }`}
          >
            พบตัวตน
          </button>
          <button
            type="button"
            onClick={() => handleSetTab('not-found')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
              linkState === 'not-found'
                ? 'bg-primary text-on-primary'
                : 'glass-pill text-on-surface-variant hover:text-on-surface'
            }`}
          >
            ไม่พบตัวตน
          </button>
        </div>
      </div>

      {linkState === 'found' ? (
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`${
              compact ? 'w-11 h-11 text-sm' : 'w-12 h-12 text-base'
            } rounded-full bg-primary text-on-primary flex items-center justify-center font-semibold border-2 border-success/40 shrink-0`}
          >
            {getInitials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-on-surface truncate">
                {displayName}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-status-approved-bg text-on-status-approved text-[11px] font-semibold whitespace-nowrap">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>เชื่อมโยงสำเร็จ</span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-xs text-on-surface-variant">
              <span>@{discordHandle.replace(/^@/, '') || '—'}</span>
              <span>·</span>
              <span className="font-mono text-xs text-on-surface">
                {discordUserId ? `ID: ${discordUserId}` : 'ยังไม่ได้ระบุ Discord User ID'}
              </span>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full glass-pill hover:bg-primary-container/60 text-primary text-[11px] font-semibold transition-colors"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-pending-bg text-on-status-pending border border-error/25 text-xs font-semibold">
              <AlertTriangle className="w-3.5 h-3.5 text-error shrink-0" />
              <span>ไม่พบตัวตนใน Discord — รอเจ้าหน้าที่แก้ไขข้อมูล</span>
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              disabled={readOnly}
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleRelink();
                }
              }}
              placeholder="ระบุ Username หรือ Discord User ID..."
              className="glass-input flex-1 px-3 py-2 rounded-xl text-xs sm:text-sm disabled:opacity-60"
            />
            <button
              type="button"
              disabled={readOnly}
              onClick={handleRelink}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-50"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span>ค้นหาและเชื่อมโยงใหม่</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
