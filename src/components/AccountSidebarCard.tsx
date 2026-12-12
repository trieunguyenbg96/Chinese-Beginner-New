import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  LogOut,
  RefreshCw,
  User,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import {
  AuthSessionTrust,
  CLOUD_SYNC_STATUS_LABELS_VI,
  CloudSyncStatusCode,
  GoogleAccountProfile,
} from '../types/authSync';
import { GoogleLogoSvg } from './AuthAccountModal';

interface AccountSidebarCardProps {
  collapsed: boolean;
  account: GoogleAccountProfile | null;
  loginEnabled: boolean;
  syncStatus: CloudSyncStatusCode;
  lastSyncedAt: string | null;
  driveEnabled: boolean;
  sessionTrust?: AuthSessionTrust;
  onOpenLogin: () => void;
  onEnableOrReauthDrive: () => void;
  onSyncNow: () => void;
  onSignOut: () => void;
}

export function formatSyncTimestampVi(iso: string | null): string {
  if (!iso) return 'Chưa có';
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return 'Chưa có';
    return dt.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return 'Chưa có';
  }
}

export const UserAvatar: React.FC<{
  account: GoogleAccountProfile;
  sizeClass?: string;
}> = ({ account, sizeClass = 'w-8 h-8' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const initials = (account.name || account.email || 'U')
    .trim()
    .slice(0, 1)
    .toUpperCase();

  if (account.picture && !imgFailed) {
    return (
      <img
        src={account.picture}
        alt={account.name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-stone-200 dark:border-slate-700 shrink-0`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} rounded-full bg-[#059669] text-white font-bold text-xs flex items-center justify-center shrink-0`}
    >
      {initials}
    </span>
  );
};

export const AccountSidebarCard: React.FC<AccountSidebarCardProps> = ({
  collapsed,
  account,
  loginEnabled,
  syncStatus,
  lastSyncedAt,
  driveEnabled,
  sessionTrust,
  onOpenLogin,
  onEnableOrReauthDrive,
  onSyncNow,
  onSignOut,
}) => {
  const statusLabel = CLOUD_SYNC_STATUS_LABELS_VI[syncStatus];
  const isBusyStatus =
    syncStatus === 'restoring_session' ||
    syncStatus === 'connecting_drive' ||
    syncStatus === 'syncing';

  const renderStatusIcon = () => {
    switch (syncStatus) {
      case 'restoring_session':
      case 'connecting_drive':
      case 'syncing':
        return (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#059669] shrink-0" />
        );
      case 'synced':
        return (
          <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] dark:text-emerald-400 shrink-0" />
        );
      case 'offline':
        return <CloudOff className="w-3.5 h-3.5 text-stone-500 shrink-0" />;
      case 'reauth_required':
      case 'error':
        return (
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        );
      case 'pending':
        return (
          <Cloud className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        );
      case 'disabled':
      default:
        return <Cloud className="w-3.5 h-3.5 text-stone-400 shrink-0" />;
    }
  };

  if (!account) {
    if (collapsed) {
      return (
        <button
          type="button"
          onClick={onOpenLogin}
          title={
            syncStatus === 'restoring_session'
              ? statusLabel
              : loginEnabled
              ? 'Đăng nhập với Google để đồng bộ tiến độ'
              : 'Chế độ Khách (Google OAuth chưa cấu hình)'
          }
          aria-label="Đăng nhập với Google"
          className="w-full flex items-center justify-center p-2 min-h-[38px] rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-[#059669] dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 transition-colors"
        >
          {syncStatus === 'restoring_session' ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <User className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      );
    }

    return (
      <div className="p-2.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-1 text-[11px] text-stone-500 dark:text-slate-400">
          <span className="font-semibold text-stone-700 dark:text-slate-300">
            {syncStatus === 'restoring_session'
              ? 'Đang khôi phục...'
              : 'Chế độ Khách'}
          </span>
          <span>Lưu cục bộ</span>
        </div>
        <button
          type="button"
          disabled={syncStatus === 'restoring_session'}
          onClick={onOpenLogin}
          className="w-full inline-flex items-center justify-center gap-2 px-2.5 py-2 min-h-[36px] text-xs font-semibold rounded-lg border border-stone-300 dark:border-slate-700 bg-white hover:bg-stone-50 dark:bg-[#131F2E] dark:hover:bg-slate-800 text-stone-800 dark:text-slate-100 disabled:opacity-60 transition-colors"
        >
          <GoogleLogoSvg className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Đăng nhập với Google</span>
        </button>
      </div>
    );
  }

  // Signed-in collapsed state
  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          disabled={isBusyStatus}
          onClick={
            !driveEnabled || syncStatus === 'reauth_required'
              ? onEnableOrReauthDrive
              : onSyncNow
          }
          title={`${account.name} (${account.email}) · ${statusLabel}`}
          className="relative rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] disabled:opacity-70"
        >
          <UserAvatar account={account} sizeClass="w-8 h-8" />
        </button>
        <button
          type="button"
          onClick={onSignOut}
          title="Đăng xuất"
          aria-label="Đăng xuất"
          className="p-1.5 rounded-lg text-stone-500 hover:text-red-700 dark:text-slate-400 dark:hover:text-red-400 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  // Signed-in expanded state
  // CRITICAL: When driveEnabled === true and syncStatus === 'reauth_required',
  // NEVER show "Bật đồng bộ" — always show "Kết nối lại Google Drive".
  const isReconnectNeeded = driveEnabled && syncStatus === 'reauth_required';
  const isEnableNeeded = !driveEnabled;

  return (
    <div className="p-2.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-2">
      <div className="flex items-center gap-2 min-w-0">
        <UserAvatar account={account} sizeClass="w-8 h-8" />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-stone-900 dark:text-slate-100 truncate">
            {account.name}
          </div>
          <div className="text-[11px] text-stone-500 dark:text-slate-400 truncate">
            {account.email}
          </div>
        </div>
      </div>

      <div className="space-y-0.5 text-[11px]">
        <div className="flex items-center gap-1.5 text-stone-700 dark:text-slate-300 font-medium">
          {renderStatusIcon()}
          <span className="truncate" title={statusLabel}>
            {statusLabel}
          </span>
        </div>
        {lastSyncedAt && (
          <div className="text-[10px] text-stone-500 dark:text-slate-400 pl-5 truncate">
            Lần cuối: {formatSyncTimestampVi(lastSyncedAt)}
          </div>
        )}
        {sessionTrust === 'cached_unverified' && isReconnectNeeded && (
          <div className="text-[10px] text-amber-700 dark:text-amber-400 pl-5 truncate">
            Đã tải lại trang · Cần xác nhận lại
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        {isBusyStatus ? (
          <button
            type="button"
            disabled
            className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 opacity-75 rounded-lg truncate"
          >
            <Loader2 className="w-3 h-3 shrink-0 animate-spin" />
            <span className="truncate">{statusLabel}</span>
          </button>
        ) : isReconnectNeeded ? (
          <button
            type="button"
            onClick={onEnableOrReauthDrive}
            title="Kết nối lại Google Drive"
            className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors truncate"
          >
            <RefreshCw className="w-3 h-3 shrink-0" />
            <span className="truncate">Kết nối lại Google Drive</span>
          </button>
        ) : isEnableNeeded ? (
          <button
            type="button"
            onClick={onEnableOrReauthDrive}
            className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors truncate"
          >
            <Cloud className="w-3 h-3 shrink-0" />
            <span className="truncate">Bật đồng bộ</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onSyncNow}
            className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-lg transition-colors truncate"
          >
            <RefreshCw className="w-3 h-3 shrink-0" />
            <span className="truncate">
              {syncStatus === 'error' ? 'Thử đồng bộ lại' : 'Đồng bộ ngay'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onSignOut}
          title="Đăng xuất"
          aria-label="Đăng xuất"
          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-stone-600 dark:text-slate-300 bg-white hover:bg-stone-100 dark:bg-[#131F2E] dark:hover:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-lg transition-colors shrink-0"
        >
          <LogOut className="w-3 h-3 shrink-0" />
          <span className="sr-only">Đăng xuất</span>
        </button>
      </div>
    </div>
  );
};
