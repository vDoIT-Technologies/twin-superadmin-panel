import { useEffect, useState } from 'react';
import { AlertCircle, Calculator, Coins, RefreshCw } from 'lucide-react';
import { FilterDropdown } from '../common/FilterDropdown';
import { packageService } from '../../services';
import { getVaultApiErrorMessage, vaultPlatformService } from '../../services/vaultPlatformService';
import { TOKEN_OPTIONS } from '../../utils/vaultPlatformHelpers';

function unwrapPackages(response) {
  const payload = response?.data ?? response?.result ?? response;
  if (Array.isArray(payload)) return payload;
  return payload?.packages ?? payload?.items ?? payload?.rows ?? [];
}

function formatQuoteValue(value) {
  if (value == null) return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function TokenQuotePanel({ env }) {
  const [token, setToken] = useState('TWIN');
  const [quoteMode, setQuoteMode] = useState('packageId');
  const [packageId, setPackageId] = useState('');
  const [planId, setPlanId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [packages, setPackages] = useState([]);
  const [isLoadingPackages, setIsLoadingPackages] = useState(false);
  const [quote, setQuote] = useState(null);
  const [isFetchingQuote, setIsFetchingQuote] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setIsLoadingPackages(true);
    packageService
      .getPackages('points')
      .then((res) => {
        if (!active) return;
        const list = unwrapPackages(res)
          .map((item) => ({
            value: String(item?._id ?? item?.id ?? item?.packageId ?? ''),
            label: item?.label || item?.name || String(item?._id ?? item?.id ?? ''),
            meta: item?.priceUSD != null ? `$${item.priceUSD}` : '',
          }))
          .filter((item) => item.value);
        setPackages(list);
      })
      .catch(() => {
        if (active) setPackages([]);
      })
      .finally(() => {
        if (active) setIsLoadingPackages(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setQuote(null);

    if (quoteMode === 'packageId' && !packageId.trim()) {
      setError('Enter or select a Package ID.');
      return;
    }

    if (quoteMode === 'planId') {
      if (!planId.trim()) {
        setError('Enter a Plan ID.');
        return;
      }
      const parsedQty = Number(quantity);
      if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
        setError('Quantity must be greater than 0.');
        return;
      }
    }

    setIsFetchingQuote(true);
    try {
      const data = await vaultPlatformService.getTokenQuote({
        token,
        ...(quoteMode === 'packageId'
          ? { packageId: packageId.trim() }
          : { planId: planId.trim(), quantity: Number(quantity) }),
        env,
      });
      setQuote(data);
    } catch (err) {
      setError(getVaultApiErrorMessage(err, 'Failed to fetch token quote.'));
    } finally {
      setIsFetchingQuote(false);
    }
  };

  const quoteEntries = quote && typeof quote === 'object' && !Array.isArray(quote)
    ? Object.entries(quote)
    : [];

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-panel xl:col-span-5">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <Calculator size={18} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Token Quote Lookup</h2>
            <p className="text-xs text-slate-500">
              Query <code className="font-mono text-[11px] text-slate-600">GET /api/v1/org/token-quote</code> for TWIN or FET purchase pricing.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <span className="block text-xs font-semibold text-slate-700">Token</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
              {TOKEN_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setToken(opt.value)}
                  className={`rounded-xl py-2 text-xs font-semibold transition ${
                    token === opt.value
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700">Pricing Source</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setQuoteMode('packageId');
                  setError('');
                }}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  quoteMode === 'packageId'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Package ID
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuoteMode('planId');
                  setError('');
                }}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  quoteMode === 'planId'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Plan ID + Quantity
              </button>
            </div>
          </div>

          {quoteMode === 'packageId' ? (
            <div className="space-y-3">
              {packages.length > 0 ? (
                <div>
                  <span className="block text-xs font-semibold text-slate-700">
                    Select Points Package
                  </span>
                  <div className="mt-1.5 [&_.filter-dropdown-trigger]:rounded-2xl [&_.filter-dropdown-trigger]:px-4 [&_.filter-dropdown-trigger]:text-sm">
                    <FilterDropdown
                      value={packages.some((item) => item.value === packageId) ? packageId : null}
                      onChange={(value) => setPackageId(value || '')}
                      options={packages}
                      placeholder={isLoadingPackages ? 'Loading packages...' : 'Choose a package'}
                      searchPlaceholder="Search packages..."
                      tone="vault"
                    />
                  </div>
                </div>
              ) : null}

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  Package ID <span className="text-rose-500">*</span>
                </span>
                <input
                  type="text"
                  value={packageId}
                  onChange={(event) => {
                    setPackageId(event.target.value);
                    setError('');
                  }}
                  placeholder="Enter packageId"
                  className="mt-1.5 h-10 w-full rounded-2xl border border-slate-200 bg-white px-4 font-mono text-sm text-slate-800 outline-none transition placeholder:font-sans placeholder:text-slate-300 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  Plan ID <span className="text-rose-500">*</span>
                </span>
                <input
                  type="text"
                  value={planId}
                  onChange={(event) => {
                    setPlanId(event.target.value);
                    setError('');
                  }}
                  placeholder="Enter planId"
                  className="mt-1.5 h-10 w-full rounded-2xl border border-slate-200 bg-white px-4 font-mono text-sm text-slate-800 outline-none transition placeholder:font-sans placeholder:text-slate-300 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  Quantity <span className="text-rose-500">*</span>
                </span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(event) => {
                    setQuantity(event.target.value);
                    setError('');
                  }}
                  className="mt-1.5 h-10 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                />
              </label>
            </div>
          )}

          {error ? (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isFetchingQuote}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
          >
            {isFetchingQuote ? <RefreshCw size={15} className="animate-spin" /> : <Coins size={15} />}
            {isFetchingQuote ? 'Fetching Quote...' : 'Get Token Quote'}
          </button>
        </form>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-panel xl:col-span-7">
        <h3 className="text-base font-semibold text-slate-900">Quote Breakdown</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Live pricing and token conversion response from the Vault Client Admin Token Quote API.
        </p>

        {!quote ? (
          <div className="mt-6 flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
            <Coins size={24} className="text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-600">No quote requested yet</p>
            <p className="mt-1 max-w-sm text-xs text-slate-400">
              Select a token and package or plan ID to retrieve the current quote.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {quoteEntries.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {quoteEntries.map(([key, val]) => (
                  <div key={key} className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {key}
                    </p>
                    <p className="mt-1 break-all text-sm font-semibold text-slate-800">
                      {formatQuoteValue(val)}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 p-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Raw Response Payload
              </p>
              <pre className="max-h-64 overflow-auto text-xs leading-5 text-emerald-300">
                {JSON.stringify(quote, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
