import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import SiteSetting from '../models/SiteSetting.js';
import Subscriber from '../models/Subscriber.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import EmailLog from '../models/EmailLog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_LOGO_PATH = path.resolve(__dirname, '../assets/pdfmart-logo.png');

export const DEFAULT_EMAIL_TEMPLATES = {
  orderVerified: {
    subject: '{{storeName}} Order #{{orderId}} Receipt and Download Access',
    headlinePrimary: 'Order Confirmed',
    headlineSecondary: 'Ready to Download',
    heroBannerUrl: '',
    bodyText:
      'Hi {{customerName}}, thank you for your order #{{orderId}} ({{totalPrice}}) on {{storeName}}. Your payment has been verified and your digital files are ready below or anytime in your Order Portal.',
    highlightTitle: 'Order Summary',
    highlightSubtitle: 'Payment Verified',
    ctaText: 'Open Order Portal',
    ctaUrl: '{{portalUrl}}',
    footerNote: '{{storeName}} Order Receipt • Need help? Reply directly to this email.',
    outerBg: '#1e293b',
    headerBg: '#0f172a',
    bodyBg: '#f8f5f2',
    primaryColor: '#dc2626',
    accentColor: '#008c7c',
    highlightBg: '#fef3c7',
  },
  orderPlaced: {
    subject: '{{storeName}} Order #{{orderId}} Received',
    headlinePrimary: 'Order Received',
    headlineSecondary: 'Verification in Progress',
    heroBannerUrl: '',
    bodyText:
      'Hi {{customerName}}, we received your order #{{orderId}} for {{totalPrice}}. Once your {{paymentMethod}} payment is confirmed, your downloads unlock automatically in your Order Portal and we will email your receipt.',
    highlightTitle: 'Order Summary',
    highlightSubtitle: 'Pending Verification',
    ctaText: 'View Order Status',
    ctaUrl: '{{portalUrl}}',
    footerNote: '{{storeName}} Order Notification • Reply directly to this email for support.',
    outerBg: '#1e293b',
    headerBg: '#0f172a',
    bodyBg: '#f8f5f2',
    primaryColor: '#dc2626',
    accentColor: '#008c7c',
    highlightBg: '#fef3c7',
  },
  newProduct: {
    subject: 'New Release on {{storeName}}: {{productName}}',
    headlinePrimary: 'New Release on',
    headlineSecondary: '{{storeName}}',
    heroBannerUrl: '',
    bodyText:
      'Hi {{customerName}}, we just added a new digital resource to our library. Explore {{productName}} and get instant access right after checkout.',
    highlightTitle: 'NEW RELEASE',
    highlightSubtitle: 'Available Now',
    ctaText: 'View Product Details',
    ctaUrl: '{{productUrl}}',
    footerNote: 'You are receiving this email because you purchased from or subscribed to {{storeName}}.',
    outerBg: '#1e293b',
    headerBg: '#0f172a',
    bodyBg: '#f8f5f2',
    primaryColor: '#dc2626',
    accentColor: '#008c7c',
    highlightBg: '#fef3c7',
  },
  customPromo: {
    subject: 'Special Offer from {{storeName}}',
    headlinePrimary: 'Exclusive Offer',
    headlineSecondary: 'For Our Customers',
    heroBannerUrl: '',
    bodyText:
      'Hi {{customerName}}, enjoy a limited-time discount across our curated digital guides, eBooks, and resources at {{storeName}}. Apply the code below at checkout.',
    highlightTitle: 'LIMITED OFFER',
    highlightSubtitle: 'Use Code: {{couponCode}}',
    ctaText: 'Browse Store',
    ctaUrl: 'https://pdfmart.evorisemedia.com/explore',
    footerNote: 'You are receiving this email because you purchased from or subscribed to {{storeName}}.',
    outerBg: '#1e293b',
    headerBg: '#0f172a',
    bodyBg: '#f8f5f2',
    primaryColor: '#dc2626',
    accentColor: '#008c7c',
    highlightBg: '#fef3c7',
  },
};

export function getMergedTemplates(settings) {
  const stored = settings?.emailTemplates || {};
  const merged = {};
  for (const key of Object.keys(DEFAULT_EMAIL_TEMPLATES)) {
    merged[key] = { ...DEFAULT_EMAIL_TEMPLATES[key], ...(stored[key] || {}) };
  }
  return merged;
}

export function getSiteBaseUrl(settings) {
  const domain = (settings?.storeDomain || 'pdfmart.evorisemedia.com').trim();
  if (domain.startsWith('http://') || domain.startsWith('https://')) {
    return domain.replace(/\/+$/, '');
  }
  return `https://${domain.replace(/\/+$/, '')}`;
}

function getApiBaseUrl() {
  return (process.env.PUBLIC_API_URL || 'https://pdfmart-evorise-media.onrender.com').replace(/\/+$/, '');
}

function toAbsoluteUrl(url, baseUrl) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  // Uploaded assets (/uploads/...) live on the Backend (Render), not Hostinger static frontend
  if (url.startsWith('/uploads/') || url.startsWith('uploads/')) {
    return `${getApiBaseUrl()}${url.startsWith('/') ? '' : '/'}${url}`;
  }
  return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
}

function getDirectDownloadUrl(rawUrl, baseUrl) {
  const resolved = toAbsoluteUrl(rawUrl, baseUrl);
  if (!resolved) return '';
  const gd1 = resolved.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
  if (gd1?.[1]) return `https://drive.google.com/uc?export=download&id=${gd1[1]}`;
  const gd2 = resolved.match(/drive\.google\.com\/open\?id=([^&#]+)/i);
  if (gd2?.[1]) return `https://drive.google.com/uc?export=download&id=${gd2[1]}`;
  if (/dropbox\.com/i.test(resolved)) {
    if (resolved.includes('dl=0')) return resolved.replace('dl=0', 'dl=1');
    if (!resolved.includes('dl=1')) return resolved + (resolved.includes('?') ? '&dl=1' : '?dl=1');
  }
  return resolved;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function interpolate(str, vars = {}) {
  return String(str ?? '').replace(/\{\{(\w+)\}\}/g, (_, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}

/**
 * Automatically save/upsert any customer email into the Subscriber collection.
 */
export async function saveCustomerEmail({ email, name = '', source = 'newsletter' }) {
  try {
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized || !/^\S+@\S+\.\S+$/.test(normalized)) return false;
    await Subscriber.findOneAndUpdate(
      { email: normalized },
      {
        $setOnInsert: { email: normalized, source, unsubscribed: false },
        ...(name ? { $set: { name: String(name).trim() } } : {}),
      },
      { upsert: true, new: true }
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolve SMTP credentials from SiteSetting with process.env fallback.
 */
export function resolveSmtpConfig(settings) {
  const host = (settings?.smtpHost || process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(settings?.smtpPort || process.env.SMTP_PORT || 465);
  const secure =
    settings?.smtpSecure !== undefined ? Boolean(settings.smtpSecure) : port === 465;
  const user = (settings?.smtpUser || process.env.SMTP_USER || '').trim();
  const rawPass = (settings?.smtpPass || process.env.SMTP_PASS || '').trim();
  const pass = rawPass.replace(/\s+/g, '');
  const fromName = (settings?.emailFromName || settings?.storeName || 'PDFMart').trim();
  // Prevent Gmail Spam/Phishing Reply-To mismatch when sending from a @gmail.com account
  let replyTo = (settings?.emailReplyTo || user || settings?.storeEmail || '').trim();
  const senderDomain = user.split('@')[1]?.toLowerCase() || '';
  const replyDomain = replyTo.split('@')[1]?.toLowerCase() || '';
  if (senderDomain === 'gmail.com' && replyDomain && replyDomain !== 'gmail.com') {
    replyTo = user;
  }
  const webhookUrl = (settings?.emailWebhookUrl || process.env.EMAIL_WEBHOOK_URL || '').trim();
  const webhookSecret = (settings?.emailWebhookSecret || process.env.EMAIL_WEBHOOK_SECRET || '').trim();
  const brevoApiKey = (settings?.brevoApiKey || process.env.BREVO_API_KEY || '').trim();
  const resendApiKey = (settings?.resendApiKey || process.env.RESEND_API_KEY || '').trim();
  return {
    host,
    port,
    secure,
    user,
    pass,
    fromName,
    replyTo,
    webhookUrl,
    webhookSecret,
    brevoApiKey,
    resendApiKey,
  };
}

export function getActiveEmailTransport(settings) {
  const cfg = resolveSmtpConfig(settings);
  if (cfg.webhookUrl) return 'webhook';
  if (cfg.brevoApiKey) return 'brevo';
  if (cfg.resendApiKey) return 'resend';
  return 'smtp';
}

export function createTransporter(settings) {
  const cfg = resolveSmtpConfig(settings);
  if (!cfg.user || !cfg.pass) {
    throw new Error('SMTP email or Gmail App Password is not configured yet.');
  }
  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    family: 4,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  return { transporter, cfg };
}

/**
 * Build a clean, deliverability-friendly, dark-mode-safe 600px HTML email.
 * - Uses inline CID logo (`cid:pdfmart-logo`) when sending, so the logo ALWAYS renders in Gmail.
 * - Zero third-party stripocdn.email image links (avoids spam flags & broken images).
 * - Crisp social text pills (no broken icon images).
 * - Transactional receipts omit Unsubscribe links (improves Gmail inbox placement).
 */
export function renderBrandedEmailHtml({
  templateKey = 'customPromo',
  template = {},
  settings = {},
  variables = {},
  order = null,
  product = null,
  recipientEmail = '',
  useCidLogo = false,
}) {
  const baseUrl = getSiteBaseUrl(settings);
  const apiBase = getApiBaseUrl();
  const baseTplKey = String(templateKey || '').replace(/^test_/, '');
  const isTransactional =
    baseTplKey === 'orderVerified' || baseTplKey === 'orderPlaced' || baseTplKey === 'adminNewOrder';
  const merged = {
    ...(DEFAULT_EMAIL_TEMPLATES[baseTplKey] || DEFAULT_EMAIL_TEMPLATES.customPromo),
    ...template,
  };

  const currency = settings?.currencySymbol || '৳';
  const storeName = settings?.storeName || 'PDFMart';
  const logoSrc = useCidLogo
    ? 'cid:pdfmart-logo'
    : toAbsoluteUrl(settings?.storeLogoUrl || '/pdfmart-logo.png', baseUrl);

  const vars = {
    storeName,
    customerName: 'Valued Customer',
    orderId: order ? String(order._id).slice(-8).toUpperCase() : 'ABCD1234',
    totalPrice: order ? `${currency} ${Number(order.totalPrice || 0).toFixed(2)}` : `${currency} 0.00`,
    paymentMethod: order ? String(order.paymentMethod || '').toUpperCase() : 'BKASH',
    trxId: order?.manualPayment?.transactionId || 'N/A',
    portalUrl: order
      ? `${baseUrl}/orders/${order._id}${order.guestAccessToken ? `?token=${order.guestAccessToken}` : ''}`
      : `${baseUrl}/orders`,
    productName: product?.name || 'Featured Digital Resource',
    productPrice: product
      ? `${currency} ${Number(
          product.discount ? product.price * (1 - product.discount / 100) : product.price || 0
        ).toFixed(2)}`
      : `${currency} 199.00`,
    productUrl: product ? `${baseUrl}/product/${product._id}` : `${baseUrl}/explore`,
    couponCode: 'EVORISE10',
    ...variables,
  };

  const subject = interpolate(merged.subject, vars);
  const headlinePrimary = escapeHtml(interpolate(merged.headlinePrimary, vars));
  const headlineSecondary = escapeHtml(interpolate(merged.headlineSecondary, vars));
  const bodyText = escapeHtml(interpolate(merged.bodyText, vars)).replace(/\n/g, '<br/>');
  const highlightTitle = escapeHtml(interpolate(merged.highlightTitle, vars));
  const highlightSubtitle = escapeHtml(interpolate(merged.highlightSubtitle, vars));
  const ctaText = escapeHtml(interpolate(merged.ctaText, vars));
  const ctaUrl = interpolate(merged.ctaUrl, vars) || vars.portalUrl;
  const footerNote = escapeHtml(interpolate(merged.footerNote, vars));
  const heroBannerUrl = toAbsoluteUrl(merged.heroBannerUrl, baseUrl);

  const outerBg = merged.outerBg || '#1e293b';
  const headerBg = merged.headerBg || '#0f172a';
  const bodyBg = merged.bodyBg || '#f8f5f2';
  const primaryColor = merged.primaryColor || '#dc2626';
  const accentColor = merged.accentColor || '#008c7c';
  const highlightBg = merged.highlightBg || '#fef3c7';

  const unsubscribeUrl = `${apiBase}/api/email/unsubscribe?email=${encodeURIComponent(
    recipientEmail || ''
  )}`;
  const privacyUrl = `${baseUrl}/privacy`;

  // Plain-text item list for strong multipart deliverability
  const textItems =
    order && Array.isArray(order.items)
      ? order.items
          .map((it, idx) => {
            const dl = it.digitalFileUrl ? getDirectDownloadUrl(it.digitalFileUrl, baseUrl) : '';
            return `${idx + 1}. ${it.name} (Qty: ${it.quantity || 1})${dl ? `\n   Download: ${dl}` : ''}`;
          })
          .join('\n')
      : '';

  // Order Items Highlight Card
  let orderItemsBlock = '';
  if (order && Array.isArray(order.items) && order.items.length > 0) {
    const showDownloads = templateKey === 'orderVerified' || order.isPaid || order.status === 'delivered';
    const rows = order.items
      .map((item, idx) => {
        const dlUrl = getDirectDownloadUrl(item.digitalFileUrl, baseUrl);
        const viewUrl = toAbsoluteUrl(item.digitalFileUrl, baseUrl);
        const imgUrl = toAbsoluteUrl(item.image, baseUrl);
        const itemPrice = `${currency} ${Number((item.price || 0) * (item.quantity || 1)).toFixed(2)}`;
        const isPlaceholder = /dummy\.pdf/i.test(String(item.digitalFileUrl || ''));
        const buttons =
          showDownloads && item.digitalFileUrl
            ? `<div style="margin-top:8px;">
                 <a href="${escapeHtml(dlUrl)}" target="_blank" style="display:inline-block;background:${accentColor};color:#ffffff;text-decoration:none;font-size:12px;font-weight:bold;padding:8px 16px;border-radius:30px;margin:2px 6px 2px 0;">Download PDF</a>
                 <a href="${escapeHtml(viewUrl)}" target="_blank" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;font-size:12px;font-weight:bold;padding:8px 16px;border-radius:30px;margin:2px 0;">Open / View Link</a>
               </div>
               ${
                 isPlaceholder
                   ? `<div style="font-size:11px;color:#b45309;margin-top:4px;">Note: Seller is finalizing your file link — check your Order Portal or WhatsApp if needed.</div>`
                   : ''
               }`
            : showDownloads
            ? `<div style="font-size:11px;color:#475569;margin-top:6px;">Open your Order Portal below or message WhatsApp for file access.</div>`
            : '';

        return `
          <tr>
            <td style="padding:12px 10px;border-bottom:1px solid #e2e8f0;vertical-align:top;background:#ffffff;">
              <table width="100%" cellspacing="0" cellpadding="0" role="presentation">
                <tr>
                  <td width="28" style="vertical-align:top;padding-right:8px;">
                    <span style="display:inline-block;width:22px;height:22px;line-height:22px;text-align:center;background:#0f172a;color:#ffffff;font-size:11px;font-weight:bold;border-radius:5px;">${idx + 1}</span>
                  </td>
                  ${
                    imgUrl
                      ? `<td width="58" style="vertical-align:top;padding-right:10px;"><img src="${escapeHtml(
                          imgUrl
                        )}" alt="" width="52" height="52" style="display:block;border-radius:6px;background:#f8fafc;border:1px solid #e2e8f0;object-fit:contain;" /></td>`
                      : ''
                  }
                  <td style="vertical-align:top;font-family:Arial,Helvetica,sans-serif;">
                    <div style="font-size:14px;font-weight:bold;color:#0f172a;line-height:19px;">${escapeHtml(
                      item.name
                    )}</div>
                    <div style="font-size:12px;color:#475569;margin-top:2px;">Qty: ${
                      item.quantity || 1
                    } &nbsp;•&nbsp; <strong style="color:#0f172a;">${escapeHtml(itemPrice)}</strong></div>
                    ${buttons}
                  </td>
                </tr>
              </table>
            </td>
          </tr>`;
      })
      .join('');

    const trxLine = order.manualPayment?.transactionId
      ? `<div style="font-size:12px;color:#334155;margin-top:4px;">Method: <strong>${escapeHtml(
          String(order.paymentMethod || '').toUpperCase()
        )}</strong> &nbsp;|&nbsp; TrxID: <strong style="font-family:monospace;">${escapeHtml(
          order.manualPayment.transactionId
        )}</strong></div>`
      : '';

    orderItemsBlock = `
      <tr>
        <td align="left" style="padding:10px 20px 26px;background-color:${bodyBg};">
          <table cellpadding="0" cellspacing="0" width="100%" bgcolor="${highlightBg}" style="border-collapse:collapse;background-color:${highlightBg};border:2px solid #f59e0b;border-radius:12px;" role="presentation">
            <tr>
              <td align="center" style="padding:16px 16px 10px;">
                <div style="font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:800;color:#0f172a;letter-spacing:0.5px;">${highlightTitle}</div>
                <div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:bold;color:#92400e;margin-top:2px;">Order #${escapeHtml(
                  vars.orderId
                )} &nbsp;•&nbsp; ${highlightSubtitle}</div>
                ${trxLine}
              </td>
            </tr>
            <tr>
              <td style="padding:0 12px 10px;">
                <table cellpadding="0" cellspacing="0" width="100%" bgcolor="#ffffff" style="border-collapse:collapse;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;" role="presentation">
                  ${rows}
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:8px 16px 16px;">
                <div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#0f172a;margin-bottom:10px;">Total Paid: <strong>${escapeHtml(
                  vars.totalPrice
                )}</strong></div>
                <a href="${escapeHtml(
                  vars.portalUrl
                )}" target="_blank" style="display:inline-block;background:${accentColor};color:#ffffff;text-decoration:none;font-size:13px;font-weight:bold;padding:12px 26px;border-radius:30px;font-family:Arial,Helvetica,sans-serif;">${ctaText}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  }

  // Featured Product Card (for newProduct campaign)
  let productSpotlightBlock = '';
  if (!order && templateKey === 'newProduct' && product) {
    const pImg = toAbsoluteUrl(product.images?.[0] || product.image || '', baseUrl);
    const oldP = Number(product.oldPrice || product.price || 0);
    const finalP = Number(product.discount ? product.price * (1 - product.discount / 100) : product.price || 0);
    const shortDesc = escapeHtml(String(product.description || '').slice(0, 150));
    productSpotlightBlock = `
      <tr>
        <td align="left" style="padding:10px 20px 26px;background-color:${bodyBg};">
          <table cellpadding="0" cellspacing="0" width="100%" bgcolor="${highlightBg}" style="border-collapse:collapse;background-color:${highlightBg};border:2px solid #f59e0b;border-radius:12px;" role="presentation">
            <tr>
              <td align="center" style="padding:18px 18px 8px;">
                <div style="font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:800;color:#0f172a;">${highlightTitle}</div>
                <div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:bold;color:#92400e;margin-top:2px;">${highlightSubtitle}</div>
              </td>
            </tr>
            ${
              pImg
                ? `<tr><td align="center" style="padding:8px 18px;"><img src="${escapeHtml(
                    pImg
                  )}" alt="" width="240" style="display:block;max-width:100%;height:auto;border-radius:10px;background:#ffffff;border:1px solid #e2e8f0;" /></td></tr>`
                : ''
            }
            <tr>
              <td align="center" style="padding:10px 22px 20px;font-family:Arial,Helvetica,sans-serif;">
                <div style="font-size:18px;font-weight:bold;color:#0f172a;margin-bottom:6px;">${escapeHtml(
                  product.name
                )}</div>
                ${shortDesc ? `<div style="font-size:13px;color:#334155;line-height:19px;margin-bottom:10px;">${shortDesc}${String(product.description || '').length > 150 ? '…' : ''}</div>` : ''}
                <div style="margin-bottom:14px;">
                  <span style="font-size:22px;font-weight:bold;color:${primaryColor};">${escapeHtml(
                    `${currency} ${finalP.toFixed(2)}`
                  )}</span>
                  ${
                    oldP > finalP
                      ? `<span style="font-size:14px;color:#64748b;text-decoration:line-through;margin-left:8px;">${escapeHtml(
                          `${currency} ${oldP.toFixed(2)}`
                        )}</span>`
                      : ''
                  }
                </div>
                <a href="${escapeHtml(
                  vars.productUrl
                )}" target="_blank" style="display:inline-block;background:${accentColor};color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:13px 30px;border-radius:30px;">${ctaText}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  }

  // Generic Promo Box
  let promoBoxBlock = '';
  if (!order && !productSpotlightBlock && (highlightTitle || highlightSubtitle)) {
    promoBoxBlock = `
      <tr>
        <td align="left" style="padding:10px 20px 26px;background-color:${bodyBg};">
          <table cellpadding="0" cellspacing="0" width="100%" bgcolor="${highlightBg}" style="border-collapse:collapse;background-color:${highlightBg};border:2px solid #f59e0b;border-radius:12px;" role="presentation">
            <tr>
              <td align="center" style="padding:22px 18px;">
                <div style="font-family:Arial,Helvetica,sans-serif;font-size:24px;font-weight:800;color:#0f172a;">${highlightTitle}</div>
                <div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:#92400e;margin:8px 0 16px;">${highlightSubtitle}</div>
                <a href="${escapeHtml(
                  ctaUrl
                )}" target="_blank" style="display:inline-block;background:${accentColor};color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:12px 28px;border-radius:30px;">${ctaText}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  }

  const socialLinks = isTransactional
    ? ''
    : [
        settings?.socialFacebook ? ['Facebook', settings.socialFacebook] : null,
        settings?.socialInstagram ? ['Instagram', settings.socialInstagram] : null,
        settings?.socialYoutube ? ['YouTube', settings.socialYoutube] : null,
        settings?.socialTwitter ? ['Website', settings.socialTwitter] : null,
      ]
        .filter(Boolean)
        .map(
          ([label, href]) =>
            `<a href="${escapeHtml(
              href
            )}" target="_blank" style="display:inline-block;color:#e2e8f0;background:rgba(255,255,255,0.12);text-decoration:none;font-size:11px;font-weight:bold;padding:6px 12px;border-radius:20px;margin:3px;">${label}</a>`
        )
        .join('');

  // Transactional receipts use a clean neutral white receipt layout (reduces Gmail Spam/Promotions flags vs dark + gold flyer banners)
  const effectiveOuterBg = isTransactional ? '#f1f5f9' : outerBg;
  const effectiveHeaderBg = isTransactional ? '#ffffff' : headerBg;
  const effectiveBodyBg = isTransactional ? '#ffffff' : bodyBg;
  const effectiveHighlightBg = isTransactional ? '#f8fafc' : highlightBg;

  const html = isTransactional
    ? `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:${effectiveOuterBg};font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <table width="100%" cellspacing="0" cellpadding="0" role="none" style="border-collapse:collapse;">
    <tr>
      <td align="center">
        <table width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:${effectiveBodyBg};border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;border-collapse:collapse;" role="none">
          <tr>
            <td align="left" style="padding:18px 24px;border-bottom:1px solid #e2e8f0;background:${effectiveHeaderBg};">
              <a href="${escapeHtml(baseUrl)}" target="_blank" style="text-decoration:none;color:#0f172a;">
                ${
                  logoSrc
                    ? `<img src="${escapeHtml(logoSrc)}" alt="${escapeHtml(storeName)}" height="32" style="display:inline-block;height:32px;width:auto;border:0;vertical-align:middle;" />`
                    : `<span style="font-size:18px;font-weight:800;color:#0f172a;">${escapeHtml(storeName)}</span>`
                }
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 24px 12px;background:${effectiveBodyBg};">
              <h1 style="margin:0;font-size:22px;font-weight:700;color:#0f172a;">${headlinePrimary} — ${headlineSecondary}</h1>
              <p style="margin:12px 0 0;font-size:14px;line-height:22px;color:#334155;">${bodyText}</p>
            </td>
          </tr>
          ${orderItemsBlock.replace(new RegExp(escapeHtml(highlightBg), 'g'), effectiveHighlightBg)}
          <tr>
            <td style="padding:16px 24px;border-top:1px solid #e2e8f0;background:#f8fafc;font-size:12px;color:#64748b;line-height:18px;">
              <div>${footerNote}</div>
              ${
                settings?.storePhone
                  ? `<div style="margin-top:4px;">Support Phone / WhatsApp: ${escapeHtml(settings.storePhone)}</div>`
                  : ''
              }
              <div style="margin-top:6px;">
                <a href="${escapeHtml(baseUrl)}" target="_blank" style="color:#0f172a;text-decoration:underline;">Visit ${escapeHtml(storeName)}</a>
                &nbsp;•&nbsp;
                <a href="${escapeHtml(privacyUrl)}" target="_blank" style="color:#64748b;text-decoration:underline;">Privacy Policy</a>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
    : `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html dir="ltr" xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
  <meta charset="UTF-8" />
  <meta content="width=device-width, initial-scale=1" name="viewport" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="width:100%;height:100%;font-family:Arial,Helvetica,sans-serif;padding:0;Margin:0;background-color:${outerBg};color:#0f172a;">
  <div style="background-color:${outerBg};padding:20px 10px;">
    <table width="100%" cellspacing="0" cellpadding="0" role="none" style="border-collapse:collapse;">
      <tr>
        <td align="center">
          <table cellspacing="0" cellpadding="0" bgcolor="${bodyBg}" align="center" width="100%" style="border-collapse:collapse;background-color:${bodyBg};max-width:600px;width:100%;border-radius:12px;overflow:hidden;" role="none">
            <!-- Header Bar with Crisp White Badge for Logo -->
            <tr>
              <td align="center" bgcolor="${headerBg}" style="padding:18px 20px;background-color:${headerBg};">
                <a href="${escapeHtml(baseUrl)}" target="_blank" style="text-decoration:none;display:inline-block;">
                  <span style="display:inline-block;background:#ffffff;padding:8px 18px;border-radius:10px;">
                    ${
                      logoSrc
                        ? `<img src="${escapeHtml(logoSrc)}" alt="${escapeHtml(
                            storeName
                          )}" height="36" style="display:block;height:36px;width:auto;border:0;margin:0 auto;" />`
                        : `<span style="font-size:20px;font-weight:800;color:#0f172a;">${escapeHtml(
                            storeName
                          )}</span>`
                    }
                  </span>
                </a>
              </td>
            </tr>
            ${
              heroBannerUrl
                ? `<tr><td align="center" style="padding:0;font-size:0px;"><img src="${escapeHtml(
                    heroBannerUrl
                  )}" alt="" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;" /></td></tr>`
                : ''
            }
            <!-- Main Message Body -->
            <tr>
              <td align="center" bgcolor="${bodyBg}" style="padding:28px 24px 16px;background-color:${bodyBg};">
                <h1 style="Margin:0;font-family:Arial,Helvetica,sans-serif;font-size:28px;font-weight:800;line-height:34px;color:${primaryColor};">${headlinePrimary}</h1>
                <h2 style="Margin:2px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:28px;font-weight:800;line-height:34px;color:${accentColor};">${headlineSecondary}</h2>
                <p style="Margin:14px 0 18px;font-family:Arial,Helvetica,sans-serif;line-height:22px;color:#334155;font-size:14px;">${bodyText}</p>
                ${
                  !order
                    ? `<a href="${escapeHtml(
                        ctaUrl
                      )}" target="_blank" style="display:inline-block;background:${accentColor};color:#ffffff;font-size:14px;font-weight:bold;padding:13px 30px;border-radius:30px;text-decoration:none;font-family:Arial,Helvetica,sans-serif;">${ctaText}</a>`
                    : ''
                }
              </td>
            </tr>
            ${orderItemsBlock}
            ${productSpotlightBlock}
            ${promoBoxBlock}
            <!-- Footer -->
            <tr>
              <td align="center" bgcolor="${headerBg}" style="padding:24px 20px;background-color:${headerBg};">
                <div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:#ffffff;margin-bottom:10px;">${escapeHtml(
                  storeName
                )}</div>
                ${socialLinks ? `<div style="margin-bottom:12px;">${socialLinks}</div>` : ''}
                ${
                  settings?.storeWhatsapp
                    ? `<div style="margin-bottom:12px;"><a href="${escapeHtml(
                        settings.storeWhatsapp
                      )}" target="_blank" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;font-size:12px;font-weight:bold;padding:8px 18px;border-radius:30px;font-family:Arial,Helvetica,sans-serif;">Chat on WhatsApp</a></div>`
                    : ''
                }
                <p style="Margin:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#cbd5e1;">${footerNote}</p>
                <p style="Margin:0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:18px;color:#94a3b8;">
                  <a href="${escapeHtml(privacyUrl)}" target="_blank" style="color:#f8fafc;text-decoration:underline;">Privacy Policy</a>
                  ${
                    !isTransactional
                      ? ` &nbsp;•&nbsp; <a href="${escapeHtml(
                          unsubscribeUrl
                        )}" target="_blank" style="color:#f8fafc;text-decoration:underline;">Unsubscribe</a>`
                      : ''
                  }
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </div>
</body>
</html>`;

  const text = `${interpolate(merged.headlinePrimary, vars)} ${interpolate(
    merged.headlineSecondary,
    vars
  )}\n\n${interpolate(merged.bodyText, vars)}${
    textItems ? `\n\nOrder Items:\n${textItems}` : ''
  }\n\n${interpolate(merged.ctaText, vars)}: ${ctaUrl}\n\n${
    settings?.storeWhatsapp ? `WhatsApp Support: ${settings.storeWhatsapp}\n` : ''
  }${storeName} — A Concern of EvoRise Media`;

  return { subject, html, text };
}

function buildLogoAttachments(useCidLogo) {
  if (!useCidLogo || !fs.existsSync(LOCAL_LOGO_PATH)) return [];
  return [
    {
      filename: 'pdfmart-logo.png',
      path: LOCAL_LOGO_PATH,
      cid: 'pdfmart-logo',
      contentType: 'image/png',
    },
  ];
}

async function sendViaHttpsTransport({ transport, cfg, to, recipientName, subject, html, text, settings }) {
  const senderEmail = cfg.user || settings?.storeEmail || 'contact.pdfmart@gmail.com';
  if (transport === 'webhook') {
    const res = await fetch(cfg.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: cfg.webhookSecret || undefined,
        to,
        recipientName,
        fromName: cfg.fromName,
        replyTo: cfg.replyTo || senderEmail,
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(15000),
    });
    const raw = await res.text();
    let parsed = {};
    try { parsed = JSON.parse(raw); } catch { /* HTML redirect/error */ }
    if (!res.ok || parsed.success === false || parsed.error) {
      throw new Error(parsed.error || parsed.message || `Apps Script webhook HTTP ${res.status}`);
    }
    return parsed.messageId || `webhook-${Date.now()}`;
  }

  if (transport === 'brevo') {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': cfg.brevoApiKey,
      },
      body: JSON.stringify({
        sender: { name: cfg.fromName, email: senderEmail },
        to: [{ email: to, name: recipientName || to }],
        replyTo: { email: cfg.replyTo || senderEmail, name: cfg.fromName },
        subject,
        htmlContent: html,
        textContent: text || undefined,
      }),
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `Brevo API error (${res.status})`);
    }
    return data.messageId || `brevo-${Date.now()}`;
  }

  if (transport === 'resend') {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.resendApiKey}`,
      },
      body: JSON.stringify({
        from: `${cfg.fromName} <${senderEmail}>`,
        to: [to],
        reply_to: cfg.replyTo || senderEmail,
        subject,
        html,
        text: text || undefined,
      }),
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `Resend API error (${res.status})`);
    }
    return data.id || `resend-${Date.now()}`;
  }

  throw new Error(`Unsupported transport: ${transport}`);
}

/**
 * Send a branded email (HTTPS Relay / Brevo / Resend on Render Free Tier, or SMTP locally)
 * and log exact outcome in EmailLog.
 */
export async function sendBrandedEmail({
  to,
  recipientName = '',
  subject,
  html,
  text = '',
  templateKey = 'custom',
  orderId,
  settings,
  extraAttachments = [],
  includeCidLogo = true,
}) {
  const activeSettings = settings || (await SiteSetting.findOne()) || {};
  const normalizedTo = String(to || '').trim().toLowerCase();
  if (!normalizedTo || !/^\S+@\S+\.\S+$/.test(normalizedTo)) {
    throw new Error('Invalid recipient email address');
  }

  const transport = getActiveEmailTransport(activeSettings);
  const cfg = resolveSmtpConfig(activeSettings);

  try {
    let messageId = '';
    if (transport !== 'smtp') {
      messageId = await sendViaHttpsTransport({
        transport,
        cfg,
        to: normalizedTo,
        recipientName,
        subject,
        html,
        text,
        settings: activeSettings,
      });
    } else {
      const { transporter } = createTransporter(activeSettings);
      const attachments = [
        ...buildLogoAttachments(includeCidLogo),
        ...(Array.isArray(extraAttachments) ? extraAttachments : []),
      ];

      const info = await transporter.sendMail({
        from: `"${cfg.fromName}" <${cfg.user}>`,
        to: normalizedTo,
        replyTo: cfg.replyTo || cfg.user,
        subject,
        html,
        text,
        attachments,
        headers: {
          'X-Entity-Ref-ID': orderId ? String(orderId) : String(Date.now()),
        },
      });
      messageId = info.messageId || '';
    }

    await EmailLog.create({
      recipient: normalizedTo,
      recipientName,
      subject,
      templateKey,
      ...(orderId ? { orderId } : {}),
      status: 'sent',
      messageId,
    }).catch(() => {});

    return { success: true, messageId, transport };
  } catch (err) {
    await EmailLog.create({
      recipient: normalizedTo,
      recipientName,
      subject,
      templateKey,
      ...(orderId ? { orderId } : {}),
      status: 'failed',
      error: err.message || 'Send failed',
    }).catch(() => {});
    throw err;
  }
}

/**
 * Hydrate order items with the latest digitalFileUrl/digitalFileName/image from Product collection
 * so updated PDFs replace any old snapshot (e.g., dummy.pdf) automatically!
 */
async function hydrateOrderWithLatestProducts(order) {
  const cloned = order.toObject ? order.toObject() : { ...order };
  const productIds = (cloned.items || [])
    .map((it) => (typeof it.product === 'object' ? it.product?._id : it.product))
    .filter(Boolean);
  if (productIds.length > 0) {
    const liveProducts = await Product.find({ _id: { $in: productIds } })
      .select('name images digitalFileUrl digitalFileName productType')
      .lean();
    const map = new Map(liveProducts.map((p) => [String(p._id), p]));
    cloned.items = (cloned.items || []).map((it) => {
      const pid = String(typeof it.product === 'object' ? it.product?._id : it.product || '');
      const live = map.get(pid);
      if (!live) return it;
      return {
        ...it,
        image: live.images?.[0] || it.image || '',
        digitalFileUrl: live.digitalFileUrl || it.digitalFileUrl || '',
        digitalFileName: live.digitalFileName || it.digitalFileName || '',
        productType: live.productType || it.productType || 'physical',
      };
    });
  }
  return cloned;
}

/**
 * Collect local PDF attachments (≤ 10 MB each) if any order items point to /uploads/...
 */
function buildOrderPdfAttachments(hydratedOrder) {
  const attachments = [];
  for (const item of hydratedOrder.items || []) {
    const raw = String(item.digitalFileUrl || '');
    if (raw.startsWith('/uploads/') || raw.startsWith('uploads/')) {
      const cleanRel = raw.replace(/^\/+/, '');
      const absPath = path.resolve(__dirname, '..', cleanRel);
      if (fs.existsSync(absPath)) {
        const stat = fs.statSync(absPath);
        if (stat.size > 0 && stat.size <= 10 * 1024 * 1024) {
          attachments.push({
            filename: item.digitalFileName || path.basename(absPath),
            path: absPath,
          });
        }
      }
    }
  }
  return attachments;
}

const inFlightOrderEmails = new Set();

/**
 * Send Order Payment Verified & Digital Product Delivery Email.
 * Uses an in-memory lock while SMTP is in flight and ONLY writes `deliveryEmailSentAt`
 * AFTER SMTP succeeds — so a failed/timed-out send NEVER falsely shows "Mailed ✓".
 */
export async function sendOrderVerifiedEmail(order, { force = false } = {}) {
  const settings = (await SiteSetting.findOne()) || {};
  if (!force && (settings.emailEnabled === false || settings.autoEmailOnVerify === false)) {
    return { skipped: true, reason: 'Auto-email disabled' };
  }

  const orderIdStr = String(order._id);
  if (inFlightOrderEmails.has(orderIdStr)) {
    return { skipped: true, reason: 'Email send is already in progress for this order.' };
  }

  if (!force && order.deliveryEmailSentAt) {
    return { skipped: true, reason: 'Already sent' };
  }

  if (force) {
    // Even on manual force resend, prevent accidental double-clicks within 15 seconds
    const recentLog = await EmailLog.findOne({
      orderId: order._id,
      templateKey: 'orderVerified',
      status: 'sent',
      createdAt: { $gt: new Date(Date.now() - 15_000) },
    }).lean();
    if (recentLog) {
      return { skipped: true, reason: 'Email was just sent a few seconds ago.' };
    }
  }

  let recipient = order.deliveryEmail || order.guestEmail || '';
  let recipientName = order.shippingAddress?.fullName || 'Customer';
  if (!recipient && order.user) {
    const u =
      typeof order.user === 'object' && order.user.email
        ? order.user
        : await User.findById(order.user).select('name email');
    if (u?.email) {
      recipient = u.email;
      recipientName = u.name || recipientName;
    }
  }
  if (!recipient) {
    return { skipped: true, reason: 'No customer email on order' };
  }

  inFlightOrderEmails.add(orderIdStr);
  try {
    await saveCustomerEmail({
      email: recipient,
      name: recipientName,
      source: order.isGuest ? 'guest_order' : 'user_order',
    });

    const hydratedOrder = await hydrateOrderWithLatestProducts(order);
    const hasDummyPdf = (hydratedOrder.items || []).some((it) =>
      /dummy\.pdf/i.test(String(it.digitalFileUrl || ''))
    );
    const pdfAttachments = buildOrderPdfAttachments(hydratedOrder);

    const useCid = getActiveEmailTransport(settings) === 'smtp' && fs.existsSync(LOCAL_LOGO_PATH);
    const templates = getMergedTemplates(settings);
    const { subject, html, text } = renderBrandedEmailHtml({
      templateKey: 'orderVerified',
      template: templates.orderVerified,
      settings,
      variables: { customerName: recipientName },
      order: hydratedOrder,
      recipientEmail: recipient,
      useCidLogo: useCid,
    });

    const result = await sendBrandedEmail({
      to: recipient,
      recipientName,
      subject,
      html,
      text,
      templateKey: 'orderVerified',
      orderId: order._id,
      settings,
      extraAttachments: pdfAttachments,
      includeCidLogo: useCid,
    });

    // Only stamp deliveryEmailSentAt AFTER SMTP confirms acceptance
    const sentAt = new Date();
    await Order.findByIdAndUpdate(order._id, { $set: { deliveryEmailSentAt: sentAt } });
    order.deliveryEmailSentAt = sentAt;

    return { ...result, hasDummyPdf, attachedCount: pdfAttachments.length };
  } catch (err) {
    const msg = String(err?.message || 'Send failed');
    if (/timeout|etimedout|econnrefused|ehostunreach/i.test(msg)) {
      throw new Error(
        `SMTP timed out (${msg}). Note: Render Free Tier blocks outbound SMTP ports 465/587 — use a free HTTP email API (Resend/Brevo) or a host that allows SMTP.`
      );
    }
    throw err;
  } finally {
    inFlightOrderEmails.delete(orderIdStr);
  }
}

/**
 * Send optional Order Placed confirmation email.
 */
export async function sendOrderPlacedEmail(order) {
  const settings = (await SiteSetting.findOne()) || {};
  if (settings.emailEnabled === false || settings.autoEmailOnOrderPlaced !== true) {
    return { skipped: true };
  }
  let recipient = order.deliveryEmail || order.guestEmail || '';
  let recipientName = order.shippingAddress?.fullName || 'Customer';
  if (!recipient && order.user) {
    const u =
      typeof order.user === 'object' && order.user.email
        ? order.user
        : await User.findById(order.user).select('name email');
    if (u?.email) {
      recipient = u.email;
      recipientName = u.name || recipientName;
    }
  }
  if (!recipient) return { skipped: true };

  const useCid = getActiveEmailTransport(settings) === 'smtp' && fs.existsSync(LOCAL_LOGO_PATH);
  const hydratedOrder = await hydrateOrderWithLatestProducts(order);
  const templates = getMergedTemplates(settings);
  const { subject, html, text } = renderBrandedEmailHtml({
    templateKey: 'orderPlaced',
    template: templates.orderPlaced,
    settings,
    variables: { customerName: recipientName },
    order: hydratedOrder,
    recipientEmail: recipient,
    useCidLogo: useCid,
  });

  const result = await sendBrandedEmail({
    to: recipient,
    recipientName,
    subject,
    html,
    text,
    templateKey: 'orderPlaced',
    orderId: order._id,
    settings,
    includeCidLogo: useCid,
  });

  order.orderPlacedEmailSentAt = new Date();
  await order.save().catch(() => {});
  return result;
}

/**
 * Send instant New Order Alert Email to Admin(s).
 * Recipients: settings.adminNotificationEmail (comma-separated) OR fallback to smtpUser / storeEmail.
 */
export async function sendAdminNewOrderEmail(order) {
  try {
    const settings = (await SiteSetting.findOne()) || {};
    if (settings.emailEnabled === false || settings.autoEmailAdminOnOrder === false) {
      return { skipped: true, reason: 'Admin order alert disabled' };
    }

    const explicitTargets = String(
      settings.adminNotificationEmail || process.env.ADMIN_NOTIFY_EMAIL || ''
    )
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter((e) => /^\S+@\S+\.\S+$/.test(e));

    let targets = explicitTargets;
    if (targets.length === 0) {
      const adminUsers = await User.find({ role: 'admin' }).select('email').lean().catch(() => []);
      const candidateList = [
        ...adminUsers.map((u) => u.email),
        settings.smtpUser,
        process.env.SMTP_USER,
        settings.storeEmail,
      ];
      targets = candidateList
        .map((e) => String(e || '').trim().toLowerCase())
        .filter((e) => /^\S+@\S+\.\S+$/.test(e) && !/example\.com$/i.test(e));
    }
    const recipients = Array.from(new Set(targets));
    if (recipients.length === 0) {
      return { skipped: true, reason: 'No admin notification email configured' };
    }

    const baseUrl = getSiteBaseUrl(settings);
    const storeName = settings.storeName || 'PDFMart';
    const currency = settings.currencySymbol || '৳';
    const shortId = String(order._id).slice(-8).toUpperCase();
    const buyerName = order.shippingAddress?.fullName || 'Guest Customer';
    const buyerPhone = order.shippingAddress?.phone || 'N/A';
    const buyerEmail = order.deliveryEmail || order.guestEmail || 'N/A';
    const paymentMethod = String(order.paymentMethod || '').toUpperCase();
    const senderNum = order.manualPayment?.senderNumber || '';
    const trxId = order.manualPayment?.transactionId || '';
    const totalFormatted = `${currency} ${Number(order.totalPrice || 0).toFixed(2)}`;
    const orderTypeLabel = order.isGuest ? 'Guest Checkout' : 'Registered Account';
    const placedAt = new Date(order.createdAt || Date.now()).toLocaleString('en-GB', {
      timeZone: 'Asia/Dhaka',
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const itemsRowsHtml = (order.items || [])
      .map(
        (it, idx) => `
          <tr>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">${idx + 1}. ${escapeHtml(it.name)}</td>
            <td align="center" style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#334155;">${it.quantity || 1}</td>
            <td align="right" style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:bold;color:#0f172a;">${currency} ${(Number(it.price || 0) * Number(it.quantity || 1)).toFixed(2)}</td>
          </tr>`
      )
      .join('');

    const itemsText = (order.items || [])
      .map((it, idx) => `${idx + 1}. ${it.name} x${it.quantity || 1} — ${currency} ${(Number(it.price || 0) * Number(it.quantity || 1)).toFixed(2)}`)
      .join('\n');

    const useCid = getActiveEmailTransport(settings) === 'smtp' && fs.existsSync(LOCAL_LOGO_PATH);
    const subject = `🛒 New Order #${shortId} (${totalFormatted}) — ${buyerName}`;
    const adminUrl = `${baseUrl}/admin`;
    const publicLogoUrl = toAbsoluteUrl(settings?.storeLogoUrl || '/pdfmart-logo.png', baseUrl);
    const logoSrc = useCid ? 'cid:pdfmart-logo' : publicLogoUrl;

    const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:18px;background:#0f172a;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <table width="100%" cellspacing="0" cellpadding="0" role="none">
    <tr><td align="center">
      <table width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;" role="none">
        <tr>
          <td align="center" style="background:#dc2626;padding:18px 20px;color:#ffffff;">
            ${logoSrc ? `<span style="display:inline-block;background:#fff;padding:6px 14px;border-radius:8px;margin-bottom:8px;"><img src="${logoSrc}" alt="${escapeHtml(storeName)}" height="28" style="display:block;height:28px;width:auto;border:0;" /></span>` : ''}
            <div style="font-size:18px;font-weight:800;margin-top:4px;">New Order Received!</div>
            <div style="font-size:13px;opacity:0.95;margin-top:2px;">Order #${escapeHtml(shortId)} • ${escapeHtml(placedAt)} (BDT)</div>
          </td>
        </tr>
        <tr>
          <td style="padding:20px;">
            <table width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:16px;" role="none">
              <tr><td style="padding:12px 14px;font-size:13px;line-height:1.7;">
                <div><strong>Customer:</strong> ${escapeHtml(buyerName)} <span style="background:#e2e8f0;color:#334155;font-size:11px;padding:2px 6px;border-radius:4px;margin-left:4px;">${orderTypeLabel}</span></div>
                <div><strong>Phone:</strong> ${escapeHtml(buyerPhone)}</div>
                <div><strong>Email:</strong> ${escapeHtml(buyerEmail)}</div>
                <div><strong>Payment:</strong> ${escapeHtml(paymentMethod)}${senderNum ? ` • From: <strong>${escapeHtml(senderNum)}</strong>` : ''}${trxId ? ` • TrxID: <strong>${escapeHtml(trxId)}</strong>` : ''}</div>
              </td></tr>
            </table>
            <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:16px;" role="none">
              <thead>
                <tr style="background:#f1f5f9;">
                  <th align="left" style="padding:8px 10px;font-size:12px;color:#475569;">Item</th>
                  <th align="center" style="padding:8px 10px;font-size:12px;color:#475569;">Qty</th>
                  <th align="right" style="padding:8px 10px;font-size:12px;color:#475569;">Subtotal</th>
                </tr>
              </thead>
              <tbody>${itemsRowsHtml}</tbody>
              <tfoot>
                <tr>
                  <td colspan="2" align="right" style="padding:10px;font-size:14px;font-weight:bold;">Total Amount:</td>
                  <td align="right" style="padding:10px;font-size:16px;font-weight:800;color:#dc2626;">${escapeHtml(totalFormatted)}</td>
                </tr>
              </tfoot>
            </table>
            <div style="text-align:center;margin-top:18px;">
              <a href="${escapeHtml(adminUrl)}" target="_blank" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:12px 26px;border-radius:8px;">Open Admin Orders Panel</a>
            </div>
          </td>
        </tr>
        <tr>
          <td align="center" style="background:#f1f5f9;padding:12px 16px;font-size:11px;color:#64748b;">
            Automated admin alert from ${escapeHtml(storeName)}
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

    const text = `New Order #${shortId} (${totalFormatted}) received on ${storeName} at ${placedAt}.\n\nCustomer: ${buyerName} (${orderTypeLabel})\nPhone: ${buyerPhone}\nEmail: ${buyerEmail}\nPayment: ${paymentMethod}${senderNum ? ' | From: ' + senderNum : ''}${trxId ? ' | TrxID: ' + trxId : ''}\n\nItems:\n${itemsText}\n\nVerify & fulfill: ${adminUrl}`;

    const results = [];
    for (const to of recipients) {
      try {
        const res = await sendBrandedEmail({
          to,
          recipientName: `${storeName} Admin`,
          subject,
          html,
          text,
          templateKey: 'adminNewOrder',
          orderId: order._id,
          settings,
          includeCidLogo: useCid,
        });
        results.push({ to, ...res });
      } catch (err) {
        results.push({ to, success: false, error: err.message });
      }
    }
    return { success: true, results };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/**
 * Collect and deduplicate ALL customer emails from Users, Guest Orders, and Newsletter Subscribers.
 */
export async function collectAllCustomerEmails() {
  const map = new Map();

  const upsert = (email, patch) => {
    const key = String(email || '').trim().toLowerCase();
    if (!key || !/^\S+@\S+\.\S+$/.test(key)) return;
    const existing = map.get(key) || {
      email: key,
      name: '',
      phone: '',
      sources: new Set(),
      ordersCount: 0,
      unsubscribed: false,
      createdAt: null,
    };
    if (patch.name && !existing.name) existing.name = patch.name;
    if (patch.phone && !existing.phone) existing.phone = patch.phone;
    if (patch.source) existing.sources.add(patch.source);
    if (patch.ordersCount) existing.ordersCount = Math.max(existing.ordersCount, patch.ordersCount);
    if (patch.unsubscribed !== undefined) existing.unsubscribed = Boolean(patch.unsubscribed);
    if (patch.createdAt && (!existing.createdAt || new Date(patch.createdAt) < new Date(existing.createdAt))) {
      existing.createdAt = patch.createdAt;
    }
    map.set(key, existing);
  };

  const [subscribers, users, guestOrders] = await Promise.all([
    Subscriber.find().lean(),
    User.find({ role: 'user' }).select('name email phone totalOrdersCount createdAt').lean(),
    Order.find({
      $or: [
        { guestEmail: { $exists: true, $ne: '' } },
        { deliveryEmail: { $exists: true, $ne: '' } },
      ],
    })
      .select('guestEmail deliveryEmail shippingAddress createdAt')
      .lean(),
  ]);

  subscribers.forEach((s) =>
    upsert(s.email, {
      name: s.name || '',
      source: s.source || 'newsletter',
      unsubscribed: s.unsubscribed,
      createdAt: s.createdAt,
    })
  );
  users.forEach((u) =>
    upsert(u.email, {
      name: u.name || '',
      phone: u.phone || '',
      source: 'user',
      ordersCount: u.totalOrdersCount || 0,
      createdAt: u.createdAt,
    })
  );
  guestOrders.forEach((o) =>
    upsert(o.deliveryEmail || o.guestEmail, {
      name: o.shippingAddress?.fullName || '',
      phone: o.shippingAddress?.phone || '',
      source: 'guest_order',
      createdAt: o.createdAt,
    })
  );

  return Array.from(map.values())
    .map((entry) => ({
      email: entry.email,
      name: entry.name || '',
      phone: entry.phone || '',
      sources: Array.from(entry.sources),
      ordersCount: entry.ordersCount,
      unsubscribed: entry.unsubscribed,
      createdAt: entry.createdAt,
    }))
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}
