import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  History,
  Percent,
  RefreshCw,
  Save,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import { FilterDropdown } from '../common/FilterDropdown';
import { getVaultApiErrorMessage, vaultPlatformService } from '../../services/vaultPlatformService';
import {
  FEE_PARTY_OPTIONS,
  FEE_SOURCE_OPTIONS,
  formatOrgDate,
  getEnvLabel,
} from '../../utils/vaultPlatformHelpers';

const DEFAULT_FORM = {
  source: 'SHARE_SALE',
  ownerPercent: '70',
  referrerPercent: '10',
  organizationPercent: '10',
  platformPercent: '10',
  referralWindowDays: '',
  unclaimedTo: 'PLATFORM',
  note: '',
};

const SPLIT_SEGMENTS = [
  { key: 'ownerPercent', label: 'Owner', color: 'bg-emerald-500', textTone: 'text-emerald-700', pillTone: 'bg-emerald-50 border-emerald-200' },
  { key: 'referrerPercent', label: 'Referrer', color: 'bg-teal-500', textTone: 'text-teal-700', pillTone: 'bg-teal-50 border-teal-200' },
  { key: 'organizationPercent', label: 'Organization', color: 'bg-sky-500', textTone: 'text-sky-700', pillTone: 'bg-sky-50 border-sky-200' },
  { key: 'platformPercent', label: 'Platform', color: 'bg-indigo-500', textTone: 'text-indigo-700', pillTone: 'bg-indigo-50 border-indigo-200' },
];

function ruleToForm(rule, fallbackSource) {
  if (!rule) return { ...DEFAULT_FORM, source: fallbackSource };
  return {
    source: rule.source || fallbackSource,
    ownerPercent: String(rule.ownerPercent ?? 0),
    referrerPercent: String(rule.referrerPercent ?? 0),
    organizationPercent: String(rule.organizationPercent ?? 0),
    platformPercent: String(rule.platformPercent ?? 0),
    referralWindowDays: rule.referralWindowDays != null ? String(rule.referralWindowDays) : '',
    unclaimedTo: rule.unclaimedTo || 'PLATFORM',
    note: '',
  };
}

export function FeeSplitRulesPanel({ env }) {
  const [source, setSource] = useState('SHARE_SALE');
  const [activeRule, setActiveRule] = useState(null);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(DEFAULT_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const loadRules = useCallback(async ({ seedForm = false } = {}) => {
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await vaultPlatformService.getFeeSplitRules({ env, source });
      setActiveRule(data?.activeRule || null);
      setHistory(Array.isArray(data?.history) ? data.history : []);
      if (seedForm) {
        setForm(ruleToForm(data?.activeRule, source));
      }
    } catch (err) {
      setLoadError(getVaultApiErrorMessage(err, 'Failed to load fee split rules.'));
      setActiveRule(null);
      setHistory([]);
    } finally {
      setIsLoading(false);
    }
  }, [env, source]);

  useEffect(() => {
    loadRules({ seedForm: true });
  }, [loadRules]);

  const percentSummary = useMemo(() => {
    const keys = ['ownerPercent', 'referrerPercent', 'organizationPercent', 'platformPercent'];
    let totalBps = 0;
    let hasInvalid = false;

    for (const key of keys) {
      const raw = String(form[key] ?? '').trim();
      const num = Number(raw);
      if (raw === '' || !Number.isFinite(num) || num < 0) {
        hasInvalid = true;
      } else {
        totalBps += Math.round(num * 100);
      }
    }

    const totalPercent = totalBps / 100;
    const isExact100 = !hasInvalid && totalBps === 10000;
    const diffPercent = (10000 - totalBps) / 100;

    return { totalBps, totalPercent, isExact100, diffPercent, hasInvalid };
  }, [form]);

  const handlePercentChange = (key, value) => {
    if (value === '' || /^\d*(\.\d{0,2})?$/.test(value)) {
      setForm((prev) => ({ ...prev, [key]: value }));
      setSubmitError('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!percentSummary.isExact100) {
      setSubmitError(
        `Combined percentages must equal exactly 100%. Current total is ${percentSummary.totalPercent.toFixed(2)}%.`,
      );
      return;
    }

    if (form.referralWindowDays.trim() !== '') {
      const days = Number(form.referralWindowDays);
      if (!Number.isInteger(days) || days < 1) {
        setSubmitError('Referral window days must be a positive whole number or left blank.');
        return;
      }
    }

    setIsSaving(true);
    setSubmitError('');
    try {
      const result = await vaultPlatformService.createFeeSplitRule({
        env,
        source: form.source,
        ownerPercent: form.ownerPercent,
        referrerPercent: form.referrerPercent,
        organizationPercent: form.organizationPercent,
        platformPercent: form.platformPercent,
        referralWindowDays: form.referralWindowDays.trim() === '' ? null : Number(form.referralWindowDays),
        unclaimedTo: form.unclaimedTo,
        note: form.note,
      });
      toast.success(result.message || 'Fee split rule created and activated.');
      await loadRules({ seedForm: true });
    } catch (err) {
      setSubmitError(getVaultApiErrorMessage(err, 'Failed to create fee split rule.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-panel sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <SlidersHorizontal size={18} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Fee Split Configuration</h2>
            <p className="text-xs text-slate-500">
              Environment: <strong className="font-semibold text-slate-700">{getEnvLabel(env)}</strong> · Creating a new rule activates it immediately.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="w-52">
            <FilterDropdown
              value={source}
              onChange={(value) => setSource(value || 'SHARE_SALE')}
              options={FEE_SOURCE_OPTIONS}
              placeholder="Fee source"
              searchable={false}
              showPlaceholderOption={false}
              tone="vault"
            />
          </div>
          <button
            type="button"
            onClick={() => loadRules({ seedForm: false })}
            disabled={isLoading}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {loadError ? (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => loadRules({ seedForm: true })}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Active Rule Summary */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-panel xl:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                <CheckCircle2 size={12} />
                Active Rule
              </span>
              <h3 className="mt-2 text-lg font-semibold text-slate-900">
                {activeRule ? activeRule.source : source}
              </h3>
            </div>
            {activeRule ? (
              <button
                type="button"
                onClick={() => setForm(ruleToForm(activeRule, source))}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700"
              >
                Use in form
              </button>
            ) : null}
          </div>

          {isLoading ? (
            <div className="mt-6 flex min-h-48 items-center justify-center gap-2 text-sm text-slate-400">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
              Loading active rule...
            </div>
          ) : !activeRule ? (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              No active fee split rule exists yet for <strong className="font-semibold">{source}</strong> in{' '}
              <strong className="font-semibold">{getEnvLabel(env)}</strong>. Create one using the form.
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {/* Segmented Bar */}
              <div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  {SPLIT_SEGMENTS.map((seg) => {
                    const pct = Number(activeRule[seg.key] || 0);
                    return pct > 0 ? (
                      <div
                        key={seg.key}
                        className={`${seg.color} transition-all`}
                        style={{ width: `${pct}%` }}
                        title={`${seg.label}: ${pct}%`}
                      />
                    ) : null;
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {SPLIT_SEGMENTS.map((seg) => (
                  <div key={seg.key} className={`rounded-2xl border p-3.5 ${seg.pillTone}`}>
                    <p className="text-xs font-semibold text-slate-500">{seg.label}</p>
                    <p className={`mt-1 text-2xl font-bold tabular-nums ${seg.textTone}`}>
                      {Number(activeRule[seg.key] ?? 0).toFixed(2).replace(/\.00$/, '')}%
                    </p>
                  </div>
                ))}
              </div>

              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-slate-50/50 text-xs">
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-slate-500">Referral Window</span>
                  <strong className="font-semibold text-slate-800">
                    {activeRule.referralWindowDays != null
                      ? `${activeRule.referralWindowDays} days`
                      : 'Unlimited'}
                  </strong>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-slate-500">Unclaimed Destination</span>
                  <strong className="font-semibold text-slate-800">{activeRule.unclaimedTo}</strong>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-slate-500">Created By</span>
                  <strong className="truncate pl-4 font-semibold text-slate-800">
                    {activeRule.createdBy || '—'}
                  </strong>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-slate-500">Activated At</span>
                  <strong className="font-semibold text-slate-800">
                    {formatOrgDate(activeRule.createdAt)}
                  </strong>
                </div>
                {activeRule.note ? (
                  <div className="px-4 py-2.5">
                    <span className="block text-slate-500">Note</span>
                    <p className="mt-1 font-medium text-slate-700">{activeRule.note}</p>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </section>

        {/* Create / Update Form */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-panel xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Create / Update Fee Split Rule</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                All four percentages must total exactly 100%. Saving archives the previous active rule.
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tabular-nums ${
                percentSummary.isExact100
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              <Percent size={12} />
              Total: {percentSummary.totalPercent.toFixed(2)}%
              {!percentSummary.isExact100 && !percentSummary.hasInvalid
                ? ` (${percentSummary.diffPercent > 0 ? `+${percentSummary.diffPercent.toFixed(2)}% needed` : `${percentSummary.diffPercent.toFixed(2)}% over`})`
                : ''}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {SPLIT_SEGMENTS.map((seg) => (
                <label key={seg.key} className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    {seg.label} Percent (%) <span className="text-rose-500">*</span>
                  </span>
                  <div className="relative mt-1.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={form[seg.key]}
                      onChange={(event) => handlePercentChange(seg.key, event.target.value)}
                      placeholder="0"
                      className="h-10 w-full rounded-2xl border border-slate-200 bg-white pl-4 pr-9 text-sm font-semibold tabular-nums text-slate-800 outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      %
                    </span>
                  </div>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  Referral Window (Days) <span className="font-normal text-slate-400">(optional)</span>
                </span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.referralWindowDays}
                  onChange={(event) => {
                    setForm((prev) => ({ ...prev, referralWindowDays: event.target.value }));
                    setSubmitError('');
                  }}
                  placeholder="Blank for unlimited"
                  className="mt-1.5 h-10 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                />
              </label>

              <div>
                <span className="block text-xs font-semibold text-slate-700">
                  Unclaimed Amount Destination
                </span>
                <div className="mt-1.5 [&_.filter-dropdown-trigger]:rounded-2xl [&_.filter-dropdown-trigger]:px-4 [&_.filter-dropdown-trigger]:text-sm">
                  <FilterDropdown
                    value={form.unclaimedTo}
                    onChange={(value) => setForm((prev) => ({ ...prev, unclaimedTo: value || 'PLATFORM' }))}
                    options={FEE_PARTY_OPTIONS}
                    placeholder="Select destination"
                    searchable={false}
                    showPlaceholderOption={false}
                    tone="vault"
                  />
                </div>
              </div>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Note <span className="font-normal text-slate-400">(optional)</span>
              </span>
              <input
                type="text"
                value={form.note}
                onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
                placeholder="Reason for updating split rule"
                className="mt-1.5 h-10 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
              />
            </label>

            {submitError ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {submitError}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setForm(ruleToForm(activeRule, source));
                  setSubmitError('');
                }}
                disabled={isSaving}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 disabled:opacity-50"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={isSaving || !percentSummary.isExact100}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save size={15} />
                {isSaving ? 'Saving Rule...' : 'Save & Activate Rule'}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Rule History */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-panel">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-slate-100 text-slate-600">
              <History size={16} />
            </span>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Rule History</h3>
              <p className="text-xs text-slate-400">{history.length} recorded rule(s)</p>
            </div>
          </div>
        </div>

        <div className="max-h-[420px] overflow-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 bg-slate-50 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
              <tr className="text-xs font-bold uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Owner</th>
                <th className="px-4 py-3.5">Referrer</th>
                <th className="px-4 py-3.5">Organization</th>
                <th className="px-4 py-3.5">Platform</th>
                <th className="px-4 py-3.5">Window</th>
                <th className="px-4 py-3.5">Unclaimed To</th>
                <th className="px-4 py-3.5">Created By</th>
                <th className="px-4 py-3.5">Created At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-xs text-slate-400">
                    Loading rule history...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-xs text-slate-400">
                    No fee split rule history found for {getEnvLabel(env)}.
                  </td>
                </tr>
              ) : (
                history.map((rule) => (
                  <tr key={rule.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          rule.active
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-100 text-slate-500'
                        }`}
                      >
                        {rule.active ? 'Active' : 'Archived'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-slate-700">
                      {rule.ownerPercent}%
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-slate-700">
                      {rule.referrerPercent}%
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-slate-700">
                      {rule.organizationPercent}%
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-slate-700">
                      {rule.platformPercent}%
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {rule.referralWindowDays != null ? `${rule.referralWindowDays}d` : 'Unlimited'}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                      {rule.unclaimedTo}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{rule.createdBy || '—'}</div>
                      {rule.note ? <div className="mt-0.5 max-w-[200px] truncate text-[11px] text-slate-400" title={rule.note}>{rule.note}</div> : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                      {formatOrgDate(rule.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
