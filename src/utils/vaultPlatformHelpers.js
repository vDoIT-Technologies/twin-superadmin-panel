export const VAULT_ENV_OPTIONS = [
  { value: 'dev', label: 'Development' },
  { value: 'staging', label: 'Staging' },
  { value: 'prod', label: 'Production' },
];

export const ORG_STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'DELETED', label: 'Deleted' },
];

export const FEE_SOURCE_OPTIONS = [
  { value: 'SHARE_SALE', label: 'Share Sale (SHARE_SALE)' },
];

export const FEE_PARTY_OPTIONS = [
  { value: 'PLATFORM', label: 'Platform' },
  { value: 'OWNER', label: 'Owner' },
  { value: 'REFERRER', label: 'Referrer' },
  { value: 'ORGANIZATION', label: 'Organization' },
];

export const TOKEN_OPTIONS = [
  { value: 'TWIN', label: 'TWIN' },
  { value: 'FET', label: 'FET' },
];

export function formatOrgDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatOrgDateShort(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getOrgStatusBadgeClass(status) {
  const normalized = String(status || '').toUpperCase();
  if (normalized === 'ACTIVE') return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  if (normalized === 'SUSPENDED') return 'border-amber-200 bg-amber-50 text-amber-700';
  if (normalized === 'DELETED') return 'border-rose-200 bg-rose-50 text-rose-700';
  return 'border-slate-200 bg-slate-100 text-slate-600';
}

export function getOrgInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function getEnvLabel(env) {
  return VAULT_ENV_OPTIONS.find((item) => item.value === env)?.label || env || '—';
}
