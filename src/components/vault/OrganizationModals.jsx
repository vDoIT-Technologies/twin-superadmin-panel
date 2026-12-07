import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  MailCheck,
  MailWarning,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { getVaultApiErrorMessage, vaultPlatformService } from '../../services/vaultPlatformService';
import { formatNumber } from '../../utils/dashboardUtils';
import { getEnvLabel } from '../../utils/vaultPlatformHelpers';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ModalShell({ title, subtitle, badge, onClose, maxWidth = 'max-w-lg', children }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        className={`max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-2xl`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            {badge ? (
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">
                {badge}
              </p>
            ) : null}
            <h2 className="mt-1 text-xl font-semibold text-slate-900">{title}</h2>
            {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-slate-300 hover:text-slate-900"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </section>
    </div>
  );
}

function CopyableValue({ label, value }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      toast.success(`${label} copied to clipboard`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className="mt-1.5 break-all font-mono text-xs text-slate-700">{value}</p>
    </div>
  );
}

export function CreateOrganizationModal({ open, defaultEnv, onClose, onCreated }) {
  const env = defaultEnv || 'dev';
  const [form, setForm] = useState({
    name: '',
    ownerEmail: '',
    slug: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);

  useEffect(() => {
    if (!open) return;
    setForm({
      name: '',
      ownerEmail: '',
      slug: '',
    });
    setErrors({});
    setSubmitError('');
    setCreatedResult(null);
  }, [open]);

  if (!open) return null;

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Organization name is required.';
    if (!form.ownerEmail.trim()) {
      next.ownerEmail = 'Owner email is required.';
    } else if (!EMAIL_PATTERN.test(form.ownerEmail.trim())) {
      next.ownerEmail = 'Enter a valid email address.';
    }
    if (form.slug.trim() && !/^[a-z0-9-]+$/i.test(form.slug.trim())) {
      next.slug = 'Slug may only contain letters, numbers, and hyphens.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const result = await vaultPlatformService.createOrganization({
        env,
        name: form.name.trim(),
        ownerEmail: form.ownerEmail.trim(),
        slug: form.slug.trim() || undefined,
      });
      setCreatedResult(result.data);
      toast.success(result.message || 'Organization created successfully.');
      onCreated?.(result.data, env);
    } catch (error) {
      setSubmitError(getVaultApiErrorMessage(error, 'Failed to create organization.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalShell
      badge="Vault Organization"
      title={createdResult ? 'Organization Created' : 'Create Organization'}
      subtitle={
        createdResult
          ? `Provisioned in ${getEnvLabel(createdResult.env || env)}.`
          : 'Provision a new client organization and assign its Vault owner.'
      }
      onClose={onClose}
    >
      {createdResult ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-emerald-900">
                {createdResult.organization?.name || form.name}
              </p>
              <p className="mt-0.5 text-xs text-emerald-700">
                Slug: <span className="font-mono">{createdResult.organization?.slug || '—'}</span> · Status:{' '}
                <span className="font-semibold">{createdResult.organization?.status || 'ACTIVE'}</span>
              </p>
              {createdResult.owner?.email ? (
                <p className="mt-1 text-xs text-emerald-700">
                  Owner: {createdResult.owner?.name ? `${createdResult.owner.name} (${createdResult.owner.email})` : createdResult.owner.email}
                </p>
              ) : null}
            </div>
          </div>

          <div
            className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold ${
              createdResult.emailSent
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {createdResult.emailSent ? <MailCheck size={16} /> : <MailWarning size={16} />}
            <span>
              {createdResult.emailSent
                ? 'Setup instructions email was delivered to the owner.'
                : 'Email delivery was not completed. Share the setup link below directly with the owner.'}
            </span>
          </div>

          {createdResult.setupLink ? (
            <CopyableValue label="Setup Link" value={createdResult.setupLink} />
          ) : null}

          {createdResult.joinCode ? (
            <CopyableValue label="Join Code" value={createdResult.joinCode} />
          ) : null}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-5 text-slate-600">
            <AlertCircle size={15} className="mt-0.5 shrink-0 text-emerald-600" />
            <span>
              The owner must already have a Vault account and must not belong to another active organization.
            </span>
          </div>

          <label className="block">
            <span className="text-sm font-semibold text-slate-700">
              Organization Name <span className="text-rose-500">*</span>
            </span>
            <input
              type="text"
              value={form.name}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, name: event.target.value }));
                setErrors((prev) => ({ ...prev, name: '' }));
              }}
              placeholder="Acme Corp"
              className="mt-2 h-10 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
            />
            {errors.name ? <p className="mt-1 text-xs font-medium text-rose-600">{errors.name}</p> : null}
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-slate-700">
              Owner Email <span className="text-rose-500">*</span>
            </span>
            <input
              type="email"
              value={form.ownerEmail}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, ownerEmail: event.target.value }));
                setErrors((prev) => ({ ...prev, ownerEmail: '' }));
              }}
              placeholder="owner@company.com"
              className="mt-2 h-10 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
            />
            {errors.ownerEmail ? <p className="mt-1 text-xs font-medium text-rose-600">{errors.ownerEmail}</p> : null}
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-slate-700">
              Slug <span className="text-xs font-normal text-slate-400">(optional)</span>
            </span>
            <input
              type="text"
              value={form.slug}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, slug: event.target.value }));
                setErrors((prev) => ({ ...prev, slug: '' }));
              }}
              placeholder="auto-generated if omitted"
              className="mt-2 h-10 w-full rounded-2xl border border-slate-200 bg-white px-4 font-mono text-sm text-slate-800 outline-none transition placeholder:font-sans placeholder:text-slate-300 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
            />
            {errors.slug ? <p className="mt-1 text-xs font-medium text-rose-600">{errors.slug}</p> : null}
          </label>

          {submitError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {submitError}
            </div>
          ) : null}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
            >
              <Plus size={16} />
              {isSubmitting ? 'Creating...' : 'Create Organization'}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

export function SuspendOrganizationModal({ open, organization, env, onClose, onSuccess }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReason('');
    setError('');
  }, [open, organization?.id]);

  if (!open || !organization) return null;

  const handleConfirm = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      const result = await vaultPlatformService.suspendOrganization(organization.id, {
        env,
        reason,
      });
      toast.success(result.message || 'Organization suspended successfully.');
      onSuccess?.(result.data);
      onClose();
    } catch (err) {
      setError(getVaultApiErrorMessage(err, 'Failed to suspend organization.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalShell
      badge="Confirmation Required"
      title="Suspend organization?"
      subtitle={`Environment: ${getEnvLabel(env)}`}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleConfirm} className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs leading-5 text-amber-900">
          <ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-600" />
          <p>
            Are you sure you want to suspend{' '}
            <strong className="font-semibold">{organization.name}</strong>? Members and admins will lose active organization privileges until unsuspended.
          </p>
        </div>

        <label className="block">
          <span className="text-sm font-semibold text-slate-700">
            Reason <span className="text-xs font-normal text-slate-400">(optional)</span>
          </span>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={3}
            placeholder="Billing issue, compliance review, etc."
            className="mt-2 w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-amber-400 focus:ring-4 focus:ring-amber-100"
          />
        </label>

        {error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-2xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-wait disabled:opacity-60"
          >
            <ShieldAlert size={15} />
            {isSubmitting ? 'Suspending...' : 'Confirm Suspend'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function UnsuspendOrganizationModal({ open, organization, env, onClose, onSuccess }) {
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
  }, [open, organization?.id]);

  if (!open || !organization) return null;

  const handleConfirm = async () => {
    setIsSubmitting(true);
    setError('');
    try {
      const result = await vaultPlatformService.unsuspendOrganization(organization.id, { env });
      toast.success(result.message || 'Organization unsuspended successfully.');
      onSuccess?.(result.data);
      onClose();
    } catch (err) {
      setError(getVaultApiErrorMessage(err, 'Failed to unsuspend organization.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalShell
      badge="Confirmation Required"
      title="Unsuspend organization?"
      subtitle={`Environment: ${getEnvLabel(env)}`}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs leading-5 text-emerald-900">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />
          <p>
            Restore active access for <strong className="font-semibold">{organization.name}</strong>?
          </p>
        </div>

        {error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
          >
            <ShieldCheck size={15} />
            {isSubmitting ? 'Unsuspending...' : 'Confirm Unsuspend'}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function AdjustWalletModal({ open, organization, currentBalance, env, onClose, onSuccess }) {
  const [mode, setMode] = useState('credit');
  const [pointsInput, setPointsInput] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMode('credit');
    setPointsInput('');
    setNote('');
    setError('');
  }, [open, organization?.id]);

  if (!open || !organization) return null;

  const trimmedPoints = pointsInput.trim();
  const isWholeIntegerString = /^\d+$/.test(trimmedPoints);
  const parsedPoints = isWholeIntegerString ? Number(trimmedPoints) : NaN;
  const isValidAmount = isWholeIntegerString && Number.isSafeInteger(parsedPoints) && parsedPoints > 0;
  const signedDelta = isValidAmount ? (mode === 'credit' ? parsedPoints : -parsedPoints) : 0;
  const hasCurrentBalance = currentBalance != null && Number.isFinite(Number(currentBalance));
  const projectedBalance = hasCurrentBalance ? Number(currentBalance) + signedDelta : null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isValidAmount) {
      setError('Enter a whole number of points greater than 0.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      const result = await vaultPlatformService.adjustOrganizationWallet(organization.id, {
        env,
        points: signedDelta,
        note,
      });
      const updatedPoints = result.data?.wallet?.points;
      const balanceText = updatedPoints != null
        ? ` New balance: ${formatNumber(updatedPoints)} pts.`
        : '';
      toast.success(`${result.message || 'Wallet adjusted successfully.'}${balanceText}`);
      onSuccess?.(result.data);
      onClose();
    } catch (err) {
      setError(getVaultApiErrorMessage(err, 'Failed to adjust organization wallet.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalShell
      badge="Wallet Adjustment"
      title={`Adjust Wallet · ${organization.name}`}
      subtitle={`Environment: ${getEnvLabel(env)}`}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {hasCurrentBalance ? (
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
            <span className="font-medium text-slate-500">Current Wallet Balance</span>
            <strong className="font-bold tabular-nums text-slate-900">
              {formatNumber(currentBalance)} pts
            </strong>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode('credit')}
            className={`rounded-xl py-2 text-sm font-semibold transition ${
              mode === 'credit'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Credit (+)
          </button>
          <button
            type="button"
            onClick={() => setMode('debit')}
            className={`rounded-xl py-2 text-sm font-semibold transition ${
              mode === 'debit'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Debit (-)
          </button>
        </div>

        <label className="block">
          <span className="text-sm font-semibold text-slate-700">
            Points <span className="text-rose-500">*</span>
          </span>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={pointsInput}
            onChange={(event) => {
              const nextValue = event.target.value;
              if (!/^\d*$/.test(nextValue)) return;
              setPointsInput(nextValue);
              setError('');
            }}
            placeholder="e.g. 5000"
            className="mt-2 h-10 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
          />
        </label>

        {isValidAmount && projectedBalance != null ? (
          <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-2.5 text-xs">
            <span className="font-medium text-slate-600">Projected Balance</span>
            <strong className={`font-bold tabular-nums ${projectedBalance < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
              {formatNumber(projectedBalance)} pts
            </strong>
          </div>
        ) : null}

        <label className="block">
          <span className="text-sm font-semibold text-slate-700">
            Note <span className="text-xs font-normal text-slate-400">(optional)</span>
          </span>
          <input
            type="text"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Reason for credit or debit"
            className="mt-2 h-10 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
          />
        </label>

        {error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-wait disabled:opacity-60 ${
              mode === 'credit'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            <Wallet size={15} />
            {isSubmitting
              ? 'Applying...'
              : mode === 'credit'
                ? 'Credit Points'
                : 'Debit Points'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
