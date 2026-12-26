import { analyticsAPI, getApiUrl } from './api';

const SESSION_KEY = 'ecom_funnel_session_id';
const LAST_CONTEXT_KEY = 'ecom_funnel_last_ctx';
const recentErrors = new Map();

export function getFunnelSessionId() {
  if (typeof window === 'undefined') return 'ssr-session';
  let sid = sessionStorage.getItem(SESSION_KEY);
  if (!sid) {
    sid = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(SESSION_KEY, sid);
  }
  return sid;
}

export function setLastJourneyContext(ctx = {}) {
  if (typeof window === 'undefined') return;
  try {
    const prev = JSON.parse(sessionStorage.getItem(LAST_CONTEXT_KEY) || '{}');
    const next = {
      ...prev,
      ...ctx,
      page: ctx.page || window.location.pathname,
      updatedAt: Date.now(),
    };
    sessionStorage.setItem(LAST_CONTEXT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function getLastJourneyContext() {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(sessionStorage.getItem(LAST_CONTEXT_KEY) || '{}');
  } catch {
    return {};
  }
}

/**
 * Non-blocking customer journey funnel tracker.
 */
export function trackFunnelStep(step, payload = {}) {
  try {
    const sessionId = getFunnelSessionId();
    const page = typeof window !== 'undefined' ? window.location.pathname : '';
    const ctx = getLastJourneyContext();

    const merged = {
      sessionId,
      step,
      page: payload.page || page,
      lastSection: payload.lastSection || ctx.lastSection || '',
      lastAction: payload.lastAction || step,
      customerName: payload.customerName || ctx.customerName || '',
      customerEmail: payload.customerEmail || ctx.customerEmail || '',
      customerPhone: payload.customerPhone || ctx.customerPhone || '',
      ...payload,
    };

    setLastJourneyContext({
      page: merged.page,
      lastSection: merged.lastSection,
      lastAction: merged.lastAction,
      ...(merged.customerName ? { customerName: merged.customerName } : {}),
      ...(merged.customerEmail ? { customerEmail: merged.customerEmail } : {}),
      ...(merged.customerPhone ? { customerPhone: merged.customerPhone } : {}),
    });

    analyticsAPI.track(merged).catch(() => {});
  } catch {
    // Never block UI on analytics
  }
}

/**
 * Automatically log any site/API problem for Admin visibility (deduplicated within 5 seconds).
 */
export function reportSiteError({
  errorMessage,
  httpStatus = 0,
  apiEndpoint = '',
  lastSection = 'api',
  lastAction = 'api_error',
} = {}) {
  try {
    if (typeof window === 'undefined') return;
    if (String(apiEndpoint).includes('/analytics/track')) return;
    const msg = String(errorMessage || 'Unknown error').slice(0, 240);
    const sig = `${httpStatus}:${apiEndpoint}:${msg}`;
    const lastTs = recentErrors.get(sig) || 0;
    if (Date.now() - lastTs < 5000) return;
    recentErrors.set(sig, Date.now());

    trackFunnelStep('site_error', {
      errorMessage: msg,
      httpStatus: Number(httpStatus) || 0,
      apiEndpoint: String(apiEndpoint || '').slice(0, 140),
      lastSection,
      lastAction,
    });
  } catch {
    // Never throw from error reporter
  }
}

/**
 * Send page-exit beacon so Admin sees which page, section, and last action caused a drop-off.
 */
export function sendPageExitBeacon() {
  try {
    if (typeof window === 'undefined' || !navigator.sendBeacon) return;
    const ctx = getLastJourneyContext();
    const page = window.location.pathname;
    if (page.startsWith('/admin')) return;
    const payload = JSON.stringify({
      sessionId: getFunnelSessionId(),
      step: 'page_exit',
      page,
      lastSection: ctx.lastSection || page,
      lastAction: ctx.lastAction || `left_${page}`,
      customerName: ctx.customerName || '',
      customerEmail: ctx.customerEmail || '',
      customerPhone: ctx.customerPhone || '',
    });
    const url = `${getApiUrl()}/analytics/track`;
    const blob = new Blob([payload], { type: 'application/json' });
    navigator.sendBeacon(url, blob);
  } catch {
    // ignore
  }
}
