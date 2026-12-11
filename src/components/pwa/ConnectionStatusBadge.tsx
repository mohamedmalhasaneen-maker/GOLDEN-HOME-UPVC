import React from 'react';
import { RefreshCw, Wifi, WifiOff, CloudUpload } from 'lucide-react';
import { SyncStatusSnapshot } from '../../pwa/syncEngine';

interface ConnectionStatusBadgeProps {
  syncStatus: SyncStatusSnapshot;
  onSyncNow?: () => void;
  compact?: boolean;
}

export const ConnectionStatusBadge: React.FC<ConnectionStatusBadgeProps> = ({
  syncStatus,
  onSyncNow,
  compact = false,
}) => {
  const { isOnline, pendingCount, syncState, statusMessage } = syncStatus;

  const isPendingOrSyncing = pendingCount > 0 || syncState === 'syncing';

  let label = 'متصل بالإنترنت 🟢';
  let pillStyle =
    'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
  let Icon = Wifi;

  if (!isOnline) {
    label = compact ? 'بدون إنترنت 🔴' : 'أنت تعمل بدون إنترنت 🔴';
    pillStyle = 'bg-rose-500/20 text-rose-200 border-rose-500/45';
    Icon = WifiOff;
  } else if (isPendingOrSyncing) {
    label = compact
      ? `بانتظار المزامنة (${pendingCount}) 🟠`
      : `هناك بيانات تنتظر المزامنة 🟠`;
    pillStyle = 'bg-amber-500/20 text-amber-200 border-amber-400/50';
    Icon = CloudUpload;
  } else if (statusMessage && syncState === 'success') {
    label = statusMessage;
    pillStyle = 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50';
  }

  return (
    <div
      data-testid="connection-status-badge"
      data-status={!isOnline ? 'offline' : isPendingOrSyncing ? 'pending' : 'online'}
      className={`inline-flex items-center gap-1.5 border rounded-xl font-black transition-all select-none ${
        compact ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'
      } ${pillStyle}`}
      dir="rtl"
    >
      <Icon size={compact ? 12 : 13} className="shrink-0" />
      <span className="whitespace-nowrap">{label}</span>

      {!compact && pendingCount > 0 && (
        <span className="bg-amber-400 text-[#0F172A] text-[10px] font-black px-1.5 py-0.2 rounded-md">
          {pendingCount}
        </span>
      )}

      {isOnline && pendingCount > 0 && onSyncNow && (
        <button
          type="button"
          onClick={onSyncNow}
          disabled={syncState === 'syncing'}
          className="mr-1 px-2 py-0.5 bg-[#FACC15] hover:bg-[#E2B90F] text-[#0F172A] rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer transition disabled:opacity-60"
          title="مزامنة البيانات المحفوظة الآن"
        >
          <RefreshCw size={10} className={syncState === 'syncing' ? 'animate-spin' : ''} />
          <span>{syncState === 'syncing' ? 'جاري...' : 'مزامنة'}</span>
        </button>
      )}
    </div>
  );
};
