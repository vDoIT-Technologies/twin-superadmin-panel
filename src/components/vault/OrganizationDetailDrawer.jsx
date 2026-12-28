import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Crown,
  Link2,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { getVaultApiErrorMessage, vaultPlatformService } from '../../services/vaultPlatformService';
import { formatNumber } from '../../utils/dashboardUtils';
import {
  formatOrgDate,
  formatOrgDateShort,
  getEnvLabel,
  getOrgInitials,
  getOrgStatusBadgeClass,
} from '../../utils/vaultPlatformHelpers';

function InfoRow({ label, value, mono = false }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-2.5 text-xs last:border-b-0">
      <span className="shrink-0 text-slate-400">{label}</span>
      <strong className={`min-w-0 truncate text-right font-semibold text-slate-700 ${mono ? 'font-mono' : ''}`}>
        {value ?? '—'}
      </strong>
    </div>
  );
}

function MemberGroup({ title, icon: Icon, iconTone, members, emptyLabel }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className={`grid h-7 w-7 place-items-center rounded-lg ${iconTone}`}>
            <Icon size={14} />
          </span>
          <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
          {members.length}
        </span>
      </div>
      {members.length === 0 ? (
        <p className="px-4 py-6 text-center text-xs text-slate-400">{emptyLabel}</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {members.map((member) => (
            <div key={member.id || member.userId} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {member.name || member.email || 'Unnamed user'}
                </p>
                <p className="truncate text-xs text-slate-400">{member.email || 'No email'}</p>
              </div>
              <div className="shrink-0 text-right">
                <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                  {member.role}
                </span>
                <p className="mt-1 text-[11px] text-slate-400">
                  Joined {formatOrgDateShort(member.joinedAt)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrganizationDetailDrawer({
  orgId,
  env,
  refreshToken = 0,
  onClose,
  onSuspendClick,
  onUnsuspendClick,
  onAdjustWalletClick,
}) {
  const [details, setDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [manualReloadKey, setManualReloadKey] = useState(0);

  useEffect(() => {
    if (!orgId) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, orgId]);

  useEffect(() => {
    if (!orgId || !env) return undefined;
    let active = true;
    setIsLoading(true);
    setError('');

    vaultPlatformService
      .getOrganizationDetails(orgId, { env })
      .then((data) => {
        if (!active) return;
        setDetails(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(getVaultApiErrorMessage(err, 'Failed to load organization details.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [env, manualReloadKey, orgId, refreshToken]);

  if (!orgId) return null;

  const org = details?.organization || null;
  const wallet = details?.wallet || { points: 0, shortfall: 0 };
  const joinLink = details?.joinLink || null;
  const seats = details?.seats || { totalSeats: 0, assignedSeats: 0 };
  const owners = Array.isArray(details?.owners) ? details.owners : [];
  const admins = Array.isArray(details?.admins) ? details.admins : [];
  const membersCount = Number(details?.membersCount ?? 0);
  const totalSeats = Number(seats.totalSeats ?? 0);
  const assignedSeats = Number(seats.assignedSeats ?? 0);
  const seatPercent = totalSeats > 0 ? Math.min(100, Math.round((assignedSeats / totalSeats) * 100)) : 0;

  const copyJoinCode = async () => {
    if (!joinLink?.code) return;
    try {
      await navigator.clipboard.writeText(joinLink.code);
      setCopiedCode(true);
      toast.success('Join code copied to clipboard');
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      toast.error('Unable to copy join code');
    }
  };

  const statusUpper = String(org?.status || '').toUpperCase();

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-950/35 backdrop-blur-xs"
      role="presentation"
      onMouseDown={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Organization details"
        className="flex h-full w-full max-w-2xl flex-col overflow-hidden border-l border-slate-200 bg-slate-50 shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-sm font-bold text-emerald-700">
              {getOrgInitials(org?.name || orgId)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-bold text-slate-900">
                  {org?.name || 'Organization Details'}
                </h2>
                {org?.status ? (
                  <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getOrgStatusBadgeClass(org.status)}`}>
                    {org.status}
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {org?.slug ? <span className="font-mono">{org.slug}</span> : null}
                {org?.slug ? ' · ' : null}
                {getEnvLabel(details?.env || env)}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setManualReloadKey((k) => k + 1)}
              disabled={isLoading}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
              aria-label="Refresh organization details"
            >
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-slate-300 hover:text-slate-900"
              aria-label="Close details"
            >
              <X size={16} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
              Loading organization details...
            </div>
          ) : error ? (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white p-6 text-center">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-rose-50 text-rose-600">
                <AlertCircle size={20} />
              </span>
              <p className="mt-3 text-sm font-semibold text-slate-800">Unable to load organization</p>
              <p className="mt-1 max-w-md text-xs text-slate-500">{error}</p>
              <button
                type="button"
                onClick={() => setManualReloadKey((k) => k + 1)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <RefreshCw size={14} />
                Retry
              </button>
            </div>
          ) : org ? (
            <div className="space-y-5">
              {/* Action Bar */}
              <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-4">
                <button
                  type="button"
                  onClick={() => onAdjustWalletClick?.(org, wallet.points)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  <Wallet size={14} />
                  Credit / Debit Wallet
                </button>
                {statusUpper === 'ACTIVE' ? (
                  <button
                    type="button"
                    onClick={() => onSuspendClick?.(org)}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
                  >
                    <ShieldAlert size={14} />
                    Suspend Organization
                  </button>
                ) : null}
                {statusUpper === 'SUSPENDED' ? (
                  <button
                    type="button"
                    onClick={() => onUnsuspendClick?.(org)}
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                  >
                    <ShieldCheck size={14} />
                    Unsuspend Organization
                  </button>
                ) : null}
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Wallet Balance</span>
                    <Wallet size={15} className="text-emerald-600" />
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                    {formatNumber(wallet.points ?? 0)}
                    <span className="ml-1 text-xs font-medium text-slate-400">pts</span>
                  </p>
                  {Number(wallet.shortfall || 0) > 0 ? (
                    <p className="mt-1 text-xs font-semibold text-rose-600">
                      Shortfall: {formatNumber(wallet.shortfall)} pts
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-400">No shortfall</p>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Members</span>
                    <Users size={15} className="text-indigo-500" />
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                    {formatNumber(membersCount)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {org.maxMembers != null ? `Limit: ${formatNumber(org.maxMembers)}` : 'No member cap'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Seats Assigned</span>
                    <Shield size={15} className="text-teal-600" />
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                    {formatNumber(assignedSeats)} / {formatNumber(totalSeats)}
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${seatPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Join Link */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                      <Link2 size={14} />
                    </span>
                    <h3 className="text-sm font-semibold text-slate-800">Join Link</h3>
                  </div>
                  {joinLink ? (
                    <button
                      type="button"
                      onClick={copyJoinCode}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700"
                    >
                      {copiedCode ? <Check size={12} /> : <Copy size={12} />}
                      {copiedCode ? 'Copied' : 'Copy Code'}
                    </button>
                  ) : null}
                </div>
                {joinLink ? (
                  <div>
                    <InfoRow label="Join Code" value={joinLink.code} mono />
                    <InfoRow label="Status" value={joinLink.enabled ? 'Enabled' : 'Disabled'} />
                    <InfoRow
                      label="Approval Required"
                      value={joinLink.requiresApproval ? 'Yes' : 'No'}
                    />
                    <InfoRow label="Expires At" value={formatOrgDate(joinLink.expiresAt)} />
                  </div>
                ) : (
                  <p className="px-4 py-5 text-center text-xs text-slate-400">
                    No active join link configured for this organization.
                  </p>
                )}
              </div>

              {/* Owners & Admins */}
              <div className="grid grid-cols-1 gap-4">
                <MemberGroup
                  title="Owners"
                  icon={Crown}
                  iconTone="bg-amber-50 text-amber-600"
                  members={owners}
                  emptyLabel="No owners assigned."
                />
                <MemberGroup
                  title="Admins"
                  icon={Shield}
                  iconTone="bg-indigo-50 text-indigo-600"
                  members={admins}
                  emptyLabel="No organization admins assigned."
                />
              </div>

              {/* Organization Metadata */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-4 py-3">
                  <h3 className="text-sm font-semibold text-slate-800">Organization Details</h3>
                </div>
                <div>
                  <InfoRow label="Organization ID" value={org.id} mono />
                  <InfoRow label="Slug" value={org.slug} mono />
                  <InfoRow label="Created By" value={org.createdBy || '—'} />
                  <InfoRow label="Created At" value={formatOrgDate(org.createdAt)} />
                  <InfoRow label="Updated At" value={formatOrgDate(org.updatedAt)} />
                  {org.suspendedAt ? (
                    <InfoRow label="Suspended At" value={formatOrgDate(org.suspendedAt)} />
                  ) : null}
                  {org.deletingAt ? (
                    <InfoRow label="Deleting At" value={formatOrgDate(org.deletingAt)} />
                  ) : null}
                  {org.deletedAt ? (
                    <InfoRow label="Deleted At" value={formatOrgDate(org.deletedAt)} />
                  ) : null}
                  <InfoRow
                    label="Max Points Per Grant"
                    value={org.maxPointsPerGrant != null ? formatNumber(org.maxPointsPerGrant) : 'Unlimited'}
                  />
                  <InfoRow
                    label="Admin Daily Limit"
                    value={org.adminDailyLimit != null ? formatNumber(org.adminDailyLimit) : 'Unlimited'}
                  />
                  <InfoRow
                    label="Allow Self Grant"
                    value={org.allowSelfGrant == null ? '—' : org.allowSelfGrant ? 'Yes' : 'No'}
                  />
                  <InfoRow
                    label="Allowed Domains"
                    value={
                      Array.isArray(org.allowedDomains) && org.allowedDomains.length > 0
                        ? org.allowedDomains.join(', ')
                        : 'Any domain'
                    }
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
