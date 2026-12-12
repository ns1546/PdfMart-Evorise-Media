import { analyticsAPI } from './api';

const SESSION_KEY = 'ecom_funnel_session_id';

export function getFunnelSessionId() {
  if (typeof window === 'undefined') return 'ssr-session';
  let sid = sessionStorage.getItem(SESSION_KEY);
  if (!sid) {
    sid = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(SESSION_KEY, sid);
  }
  return sid;
}

/**
 * Non-blocking customer journey funnel tracker.
 * @param {'visit'|'product_view'|'add_to_cart'|'checkout_started'|'shipping_filled'|'payment_selected'|'order_failed'|'order_completed'} step
 * @param {object} [payload]
 */
export function trackFunnelStep(step, payload = {}) {
  try {
    const sessionId = getFunnelSessionId();
    const page = typeof window !== 'undefined' ? window.location.pathname : '';
    analyticsAPI
      .track({
        sessionId,
        step,
        page,
        ...payload,
      })
      .catch(() => {});
  } catch {
    // Never block UI on analytics
  }
}
