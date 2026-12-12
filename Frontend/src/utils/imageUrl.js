import { getApiUrl } from '../services/api';

const FALLBACK_PRODUCT_IMG =
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&fit=crop';

export function resolveImageUrl(url, fallback = FALLBACK_PRODUCT_IMG) {
  if (!url) return fallback;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (url.startsWith('/uploads')) {
    const base = getApiUrl().replace(/\/api\/?$/, '');
    return `${base}${url}`;
  }
  return url;
}

export default resolveImageUrl;
