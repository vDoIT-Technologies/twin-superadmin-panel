import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Eye,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../app/AuthContext';
import { FilterContext } from '../app/FilterContext';
import { FilterDropdown } from '../components/common/FilterDropdown';
import { TruncatedText } from '../components/common/TruncatedText';
import { FeeSplitRulesPanel } from '../components/vault/FeeSplitRulesPanel';
import { OrganizationDetailDrawer } from '../components/vault/OrganizationDetailDrawer';
import {
  AdjustWalletModal,
  CreateOrganizationModal,
  SuspendOrganizationModal,
  UnsuspendOrganizationModal,
} from '../components/vault/OrganizationModals';
import { TokenQuotePanel } from '../components/vault/TokenQuotePanel';
import { getVaultApiErrorMessage, vaultPlatformService } from '../services/vaultPlatformService';
import { formatNumber } from '../utils/dashboardUtils';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import {
  formatOrgDateShort,
  getEnvLabel,
  getOrgInitials,
  getOrgStatusBadgeClass,
  ORG_STATUS_OPTIONS,
} from '../utils/vaultPlatformHelpers';

const PAGE_SIZE = 10;

const TABS = [
  { id: 'organizations', label: 'Organizations', icon: Building2 },
  { id: 'fee-splits', label: 'Fee Split Rules', icon: SlidersHorizontal },
  { id: 'token-quote', label: 'Token Quote', icon: Coins },
];

function resolveInitialEnv(appEnvironment, filterEnvs) {
  if (appEnvironment && ['dev', 'staging', 'prod'].includes(appEnvironment)) {
    return appEnvironment;
  }
  if (Array.isArray(filterEnvs) && filterEnvs.length === 1 && ['dev', 'staging', 'prod'].includes(filterEnvs[0])) {
    return filterEnvs[0];
  }
  return 'dev';
}

export function OrganizationsPage() {
  const { appEnvironment } = useAuth();
  const { filters } = useContext(FilterContext);

  const activeEnv = useMemo(
    () => resolveInitialEnv(appEnvironment, filters.envs),
    [appEnvironment, filters.envs],
  );
  const [activeTab, setActiveTab] = useState('organizations');

  // Organizations list state
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebouncedValue(searchQuery.trim(), 300);
  const [statusFilter, setStatusFilter] = useState(null);
  const [page, setPage] = useState(1);
  const [orgs, setOrgs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: PAGE_SIZE, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Modals & detail drawer state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedOrgId, setSelectedOrgId] = useState(null);
  const [detailRefreshToken, setDetailRefreshToken] = useState(0);
  const [suspendTarget, setSuspendTarget] = useState(null);
  const [unsuspendTarget, setUnsuspendTarget] = useState(null);
  const [walletTarget, setWalletTarget] = useState(null);

  const fetchOrganizations = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await vaultPlatformService.listOrganizations({
        env: activeEnv,
        status: statusFilter || undefined,
        search: debouncedSearch || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setOrgs(Array.isArray(data?.items) ? data.items : []);
      setPagination({
        total: Number(data?.total ?? 0),
        page: Number(data?.page ?? page),
        limit: Number(data?.limit ?? PAGE_SIZE),
        totalPages: Math.max(1, Number(data?.totalPages ?? 1)),
      });
    } catch (err) {
      setOrgs([]);
      setPagination({ total: 0, page: 1, limit: PAGE_SIZE, totalPages: 1 });
      setLoadError(getVaultApiErrorMessage(err, 'Failed to load organizations.'));
    } finally {
      setIsLoading(false);
    }
  }, [activeEnv, debouncedSearch, page, statusFilter]);

  useEffect(() => {
    if (activeTab !== 'organizations') return;
    fetchOrganizations();
  }, [activeTab, fetchOrganizations, reloadKey]);

  const handleMutationSuccess = () => {
    setReloadKey((k) => k + 1);
    if (selectedOrgId) {
      setDetailRefreshToken((k) => k + 1);
    }
  };

  const pageStart = orgs.length === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const pageEnd = orgs.length === 0 ? 0 : pageStart + orgs.length - 1;

  return (
    <section className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="overflow-visible rounded-[2rem] border border-emerald-100 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.22),transparent_34%),radial-gradient(circle_at_right,rgba(20,184,166,0.18),transparent_28%),linear-gradient(135deg,#ecfdf5_0%,#f8fafc_52%,#effff8_100%)] p-4 shadow-panel sm:p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">
              <Sparkles size={12} />
              Vault SuperAdmin Platform
            </span>
            <h1 className="mt-2 text-[1.7rem] font-semibold tracking-tight text-slate-900 sm:text-[1.85rem]">
              Organizations &amp; Fee Splits
            </h1>
            <p className="mt-1 text-sm leading-5 text-slate-600">
              Manage Vault client organizations, wallet point balances, share-sale fee split rules, and token purchase quotes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeTab === 'organizations' ? (
              <button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <Plus size={15} />
                Create Organization
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white text-slate-500 ring-1 ring-slate-200 hover:text-emerald-700'
              }`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'organizations' ? (
        <section className="overflow-visible rounded-3xl border border-slate-200 bg-white shadow-panel">
          {/* Filters Bar */}
          <div className="border-b border-slate-100 px-5 py-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
              <label className="flex h-10 w-full shrink-0 items-center gap-2 rounded-xl bg-slate-50 px-3 text-slate-400 xl:w-80">
                <Search size={15} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name, slug, or owner email..."
                  className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
              </label>

              <div className="w-full sm:w-52">
                <FilterDropdown
                  value={statusFilter}
                  onChange={(value) => {
                    setStatusFilter(value);
                    setPage(1);
                  }}
                  options={ORG_STATUS_OPTIONS}
                  placeholder="All statuses"
                  searchable={false}
                  tone="vault"
                />
              </div>

              <div className="flex items-center gap-2 xl:ml-auto">
                <button
                  type="button"
                  onClick={() => setReloadKey((k) => k + 1)}
                  disabled={isLoading}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-sm font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
                >
                  <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
                  Refresh
                </button>
              </div>
            </div>
          </div>

          {loadError ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-600">
                <AlertCircle size={22} />
              </span>
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                Organizations could not be loaded
              </h2>
              <p className="mt-1 max-w-md text-xs text-slate-500">{loadError}</p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <RefreshCw size={14} />
                Retry
              </button>
            </div>
          ) : (
            <>
              <div className="relative">
                <div className="max-h-[65vh] overflow-auto">
                  <table className="w-full min-w-[960px] border-collapse text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-slate-50 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                      <tr className="text-xs font-bold uppercase tracking-wide text-slate-400">
                        <th className="px-4 py-3.5">Organization</th>
                        <th className="px-4 py-3.5">Owner Email</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Wallet Points</th>
                        <th className="px-4 py-3.5">Members</th>
                        <th className="px-4 py-3.5">Created</th>
                        <th className="px-4 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {isLoading ? (
                        <tr>
                          <td colSpan={7} className="h-44" />
                        </tr>
                      ) : orgs.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-5 py-14 text-center text-sm text-slate-400">
                            No organizations found in {getEnvLabel(activeEnv)}.
                          </td>
                        </tr>
                      ) : (
                        orgs.map((org) => {
                          const statusUpper = String(org.status || '').toUpperCase();
                          return (
                            <tr
                              key={org.id}
                              onClick={() => setSelectedOrgId(org.id)}
                              className="cursor-pointer transition hover:bg-slate-50"
                            >
                              <td className="px-4 py-3.5">
                                <div className="flex max-w-[260px] items-center gap-3">
                                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                                    {getOrgInitials(org.name)}
                                  </span>
                                  <div className="min-w-0">
                                    <strong className="block font-semibold text-slate-800">
                                      <TruncatedText value={org.name} />
                                    </strong>
                                    <span className="mt-0.5 block font-mono text-xs text-slate-400">
                                      <TruncatedText value={org.slug} />
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3.5 text-slate-600">
                                <div className="max-w-[220px]">
                                  <TruncatedText value={org.ownerEmail || '—'} />
                                </div>
                              </td>
                              <td className="px-4 py-3.5">
                                <span
                                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getOrgStatusBadgeClass(org.status)}`}
                                >
                                  {org.status}
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-4 py-3.5 tabular-nums">
                                <div className="font-semibold text-slate-800">
                                  {formatNumber(org.walletPoints ?? 0)} pts
                                </div>
                                {Number(org.walletShortfall || 0) > 0 ? (
                                  <div className="text-[11px] font-semibold text-rose-600">
                                    Shortfall: {formatNumber(org.walletShortfall)}
                                  </div>
                                ) : null}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-slate-600">
                                {formatNumber(org.memberCount ?? 0)}
                                {org.maxMembers != null ? (
                                  <span className="text-slate-400"> / {formatNumber(org.maxMembers)}</span>
                                ) : null}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                                {formatOrgDateShort(org.createdAt)}
                              </td>
                              <td
                                className="whitespace-nowrap px-4 py-3.5 text-right"
                                onClick={(event) => event.stopPropagation()}
                              >
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedOrgId(org.id)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700"
                                    title="View organization details"
                                  >
                                    <Eye size={13} />
                                    Details
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setWalletTarget({
                                        organization: org,
                                        currentBalance: org.walletPoints ?? 0,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                                    title="Credit or debit wallet"
                                  >
                                    <Wallet size={13} />
                                    Wallet
                                  </button>
                                  {statusUpper === 'ACTIVE' ? (
                                    <button
                                      type="button"
                                      onClick={() => setSuspendTarget(org)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
                                      title="Suspend organization"
                                    >
                                      <ShieldAlert size={13} />
                                      Suspend
                                    </button>
                                  ) : null}
                                  {statusUpper === 'SUSPENDED' ? (
                                    <button
                                      type="button"
                                      onClick={() => setUnsuspendTarget(org)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                                      title="Unsuspend organization"
                                    >
                                      <ShieldCheck size={13} />
                                      Unsuspend
                                    </button>
                                  ) : null}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {isLoading ? (
                  <div className="pointer-events-none absolute inset-x-0 top-12 flex h-40 items-center justify-center gap-2 text-sm text-slate-400">
                    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-emerald-100 border-t-emerald-600" />
                    <span>Loading organizations...</span>
                  </div>
                ) : null}
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-400">
                <span>
                  {pageStart}-{pageEnd} of {pagination.total}
                </span>
                <div className="flex items-center gap-2 font-medium text-slate-600">
                  <button
                    type="button"
                    disabled={pagination.page <= 1 || isLoading}
                    aria-label="Previous page"
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 disabled:opacity-40"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span>
                    {pagination.page} / {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages || isLoading}
                    aria-label="Next page"
                    onClick={() => setPage((prev) => Math.min(pagination.totalPages, prev + 1))}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 disabled:opacity-40"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      ) : activeTab === 'fee-splits' ? (
        <FeeSplitRulesPanel env={activeEnv} />
      ) : (
        <TokenQuotePanel env={activeEnv} />
      )}

      {/* Organization Detail Drawer */}
      <OrganizationDetailDrawer
        orgId={selectedOrgId}
        env={activeEnv}
        refreshToken={detailRefreshToken}
        onClose={() => setSelectedOrgId(null)}
        onSuspendClick={(org) => setSuspendTarget(org)}
        onUnsuspendClick={(org) => setUnsuspendTarget(org)}
        onAdjustWalletClick={(org, currentBalance) =>
          setWalletTarget({ organization: org, currentBalance })
        }
      />

      {/* Modals */}
      <CreateOrganizationModal
        open={isCreateOpen}
        defaultEnv={activeEnv}
        onClose={() => setIsCreateOpen(false)}
        onCreated={() => {
          setPage(1);
          setReloadKey((k) => k + 1);
        }}
      />

      <SuspendOrganizationModal
        open={Boolean(suspendTarget)}
        organization={suspendTarget}
        env={activeEnv}
        onClose={() => setSuspendTarget(null)}
        onSuccess={handleMutationSuccess}
      />

      <UnsuspendOrganizationModal
        open={Boolean(unsuspendTarget)}
        organization={unsuspendTarget}
        env={activeEnv}
        onClose={() => setUnsuspendTarget(null)}
        onSuccess={handleMutationSuccess}
      />

      <AdjustWalletModal
        open={Boolean(walletTarget)}
        organization={walletTarget?.organization}
        currentBalance={walletTarget?.currentBalance}
        env={activeEnv}
        onClose={() => setWalletTarget(null)}
        onSuccess={handleMutationSuccess}
      />
    </section>
  );
}
