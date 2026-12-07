import axios from 'axios';
import api from './httpClient';

const VAULT_BASE_PATH = '/api/v1/vault';
const TOKEN_QUOTE_PATH = '/api/v1/org/token-quote';
const VAULT_CLIENT_API_BASE = import.meta.env.VITE_VAULT_API_URL || '';

function unwrapResponse(response) {
  const body = response?.data;
  if (body && Object.prototype.hasOwnProperty.call(body, 'data')) {
    return body.data;
  }
  return body;
}

function unwrapWithMessage(response) {
  const body = response?.data;
  const data = body && Object.prototype.hasOwnProperty.call(body, 'data') ? body.data : body;
  return {
    data,
    message: body?.message || '',
  };
}

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value != null && value !== ''),
  );
}

export function getVaultApiErrorMessage(error, fallback = 'Request failed. Please try again.') {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

export const vaultPlatformService = {
  async listOrganizations({ env, status, search, page = 1, limit = 20 } = {}) {
    const response = await api.get(`${VAULT_BASE_PATH}/organizations`, {
      params: cleanParams({ env, status, search, page, limit }),
    });
    return unwrapResponse(response);
  },

  async getOrganizationDetails(orgId, { env } = {}) {
    const response = await api.get(
      `${VAULT_BASE_PATH}/organizations/${encodeURIComponent(orgId)}`,
      { params: cleanParams({ env }) },
    );
    return unwrapResponse(response);
  },

  async createOrganization({ env, name, ownerEmail, slug }) {
    const payload = {
      env,
      name: String(name ?? '').trim(),
      ownerEmail: String(ownerEmail ?? '').trim(),
      ...(slug && String(slug).trim() ? { slug: String(slug).trim() } : {}),
    };
    const response = await api.post(`${VAULT_BASE_PATH}/organizations`, payload);
    return unwrapWithMessage(response);
  },

  async suspendOrganization(orgId, { env, reason } = {}) {
    const payload = {
      env,
      ...(reason && String(reason).trim() ? { reason: String(reason).trim() } : {}),
    };
    const response = await api.post(
      `${VAULT_BASE_PATH}/organizations/${encodeURIComponent(orgId)}/suspend`,
      payload,
    );
    return unwrapWithMessage(response);
  },

  async unsuspendOrganization(orgId, { env } = {}) {
    const response = await api.post(
      `${VAULT_BASE_PATH}/organizations/${encodeURIComponent(orgId)}/unsuspend`,
      { env },
    );
    return unwrapWithMessage(response);
  },

  async adjustOrganizationWallet(orgId, { env, points, note } = {}) {
    const payload = {
      env,
      points: Number(points),
      ...(note && String(note).trim() ? { note: String(note).trim() } : {}),
    };
    const response = await api.post(
      `${VAULT_BASE_PATH}/organizations/${encodeURIComponent(orgId)}/wallet/adjust`,
      payload,
    );
    return unwrapWithMessage(response);
  },

  async getFeeSplitRules({ env, source = 'SHARE_SALE' } = {}) {
    const response = await api.get(`${VAULT_BASE_PATH}/fee-split-rules`, {
      params: cleanParams({ env, source }),
    });
    return unwrapResponse(response);
  },

  async createFeeSplitRule({
    env,
    source = 'SHARE_SALE',
    ownerPercent,
    referrerPercent,
    organizationPercent,
    platformPercent,
    referralWindowDays,
    unclaimedTo = 'PLATFORM',
    note,
  }) {
    const payload = {
      env,
      source: source || 'SHARE_SALE',
      ownerPercent: Number(ownerPercent),
      referrerPercent: Number(referrerPercent),
      organizationPercent: Number(organizationPercent),
      platformPercent: Number(platformPercent),
      ...(referralWindowDays !== '' && referralWindowDays != null
        ? { referralWindowDays: Number(referralWindowDays) }
        : {}),
      ...(unclaimedTo ? { unclaimedTo } : {}),
      ...(note && String(note).trim() ? { note: String(note).trim() } : {}),
    };
    const response = await api.post(`${VAULT_BASE_PATH}/fee-split-rules`, payload);
    return unwrapWithMessage(response);
  },

  async getTokenQuote({ token, packageId, planId, quantity, env } = {}) {
    const params = cleanParams({
      token,
      packageId,
      planId,
      quantity: planId && quantity != null && quantity !== '' ? Number(quantity) : undefined,
      env,
    });

    if (VAULT_CLIENT_API_BASE) {
      const response = await axios.get(`${VAULT_CLIENT_API_BASE.replace(/\/+$/, '')}${TOKEN_QUOTE_PATH}`, {
        params,
      });
      return unwrapResponse(response);
    }

    const response = await api.get(TOKEN_QUOTE_PATH, { params });
    return unwrapResponse(response);
  },
};
