import nodemailer from 'nodemailer';
import SiteSetting from '../models/SiteSetting.js';
import Subscriber from '../models/Subscriber.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import EmailLog from '../models/EmailLog.js';

export const DEFAULT_EMAIL_TEMPLATES = {
  orderVerified: {
    subject: 'Your Payment is Verified! Download Your {{storeName}} Order #{{orderId}}',
    headlinePrimary: 'Payment Verified &',
    headlineSecondary: 'Your Files Are Ready!',
    heroBannerUrl: '',
    bodyText:
      'Hi {{customerName}}, thank you for shopping with {{storeName}}! Your payment for order #{{orderId}} ({{totalPrice}}) has been verified. Use the secure buttons below to download your digital products or open your permanent Order Portal anytime.',
    highlightTitle: 'YOUR ORDER',
    highlightSubtitle: 'Instant Access',
    ctaText: 'OPEN MY ORDER PORTAL',
    ctaUrl: '{{portalUrl}}',
    footerNote: 'Thank you for choosing {{storeName}} — A Concern of EvoRise Media.',
    outerBg: '#213049',
    headerBg: '#1c283d',
    bodyBg: '#f4ece7',
    primaryColor: '#FF564E',
    accentColor: '#008c7c',
    highlightBg: '#F4C456',
  },
  orderPlaced: {
    subject: 'Order Received #{{orderId}} — {{storeName}}',
    headlinePrimary: 'Thank You For',
    headlineSecondary: 'Your Order!',
    heroBannerUrl: '',
    bodyText:
      'Hi {{customerName}}, we received your order #{{orderId}} for {{totalPrice}}. Our team is verifying your payment ({{paymentMethod}}). As soon as it is confirmed, your downloads unlock automatically in your Order Portal and we will send your instant delivery email.',
    highlightTitle: 'ORDER RECEIVED',
    highlightSubtitle: 'Verification Pending',
    ctaText: 'TRACK MY ORDER',
    ctaUrl: '{{portalUrl}}',
    footerNote: 'Questions? Reply to this email or contact {{storeName}} support.',
    outerBg: '#213049',
    headerBg: '#1c283d',
    bodyBg: '#f4ece7',
    primaryColor: '#FF564E',
    accentColor: '#008c7c',
    highlightBg: '#F4C456',
  },
  newProduct: {
    subject: 'New Release: {{productName}} is now live on {{storeName}}!',
    headlinePrimary: 'Fresh Drop on',
    headlineSecondary: '{{storeName}}!',
    heroBannerUrl: '',
    bodyText:
      'Hi {{customerName}}, we just added a brand-new release to our library! Check out {{productName}} today and grab it with instant access right after checkout.',
    highlightTitle: 'NEW RELEASE',
    highlightSubtitle: 'SPECIAL LAUNCH',
    ctaText: 'VIEW & GET IT NOW',
    ctaUrl: '{{productUrl}}',
    footerNote: 'You are receiving this email because you ordered from or subscribed to {{storeName}}.',
    outerBg: '#213049',
    headerBg: '#1c283d',
    bodyBg: '#f4ece7',
    primaryColor: '#FF564E',
    accentColor: '#008c7c',
    highlightBg: '#F4C456',
  },
  customPromo: {
    subject: 'Special Offer Inside — Save Big at {{storeName}}!',
    headlinePrimary: 'Exclusive Offer',
    headlineSecondary: 'Just For You!',
    heroBannerUrl: '',
    bodyText:
      'Hi {{customerName}}, enjoy a limited-time offer across our best-selling PDF guides, eBooks, and resources at {{storeName}}. Use the code below during checkout before it expires!',
    highlightTitle: 'LIMITED OFFER',
    highlightSubtitle: 'Use Code: {{couponCode}}',
    ctaText: 'SHOP OFFER NOW',
    ctaUrl: 'https://pdfmart.evorisemedia.com/explore',
    footerNote: 'You are receiving this email because you ordered from or subscribed to {{storeName}}.',
    outerBg: '#213049',
    headerBg: '#1c283d',
    bodyBg: '#f4ece7',
    primaryColor: '#FF564E',
    accentColor: '#008c7c',
    highlightBg: '#F4C456',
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

function toAbsoluteUrl(url, baseUrl) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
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
  const pass = rawPass.replace(/\s+/g, ''); // Gmail app passwords work without spaces
  const fromName = (settings?.emailFromName || settings?.storeName || 'PDFMart').trim();
  const replyTo = (settings?.emailReplyTo || settings?.storeEmail || user || '').trim();
  return { host, port, secure, user, pass, fromName, replyTo };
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
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });
  return { transporter, cfg };
}

/**
 * Build a responsive 600px Stripo-style HTML email matching the user's pasted theme:
 * - Outer navy wrapper (#213049)
 * - Dark navy logo header (#1c283d)
 * - Optional full-width hero banner
 * - Warm cream content body (#f4ece7) with bold Changa headings (#FF564E + #008c7c)
 * - Gold highlight card (#F4C456) for Order Downloads / New Product Spotlight / Coupon Code
 * - Navy footer (#213049) with white social icons, privacy & unsubscribe links
 */
export function renderBrandedEmailHtml({
  templateKey = 'customPromo',
  template = {},
  settings = {},
  variables = {},
  order = null,
  product = null,
  recipientEmail = '',
}) {
  const baseUrl = getSiteBaseUrl(settings);
  const apiBase = (process.env.PUBLIC_API_URL || 'https://pdfmart-evorise-media.onrender.com').replace(/\/+$/, '');
  const merged = {
    ...(DEFAULT_EMAIL_TEMPLATES[templateKey] || DEFAULT_EMAIL_TEMPLATES.customPromo),
    ...template,
  };

  const currency = settings?.currencySymbol || '৳';
  const storeName = settings?.storeName || 'PDFMart';
  const logoUrl = toAbsoluteUrl(settings?.storeLogoUrl || '/pdfmart-logo.png', baseUrl);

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

  const outerBg = merged.outerBg || '#213049';
  const headerBg = merged.headerBg || '#1c283d';
  const bodyBg = merged.bodyBg || '#f4ece7';
  const primaryColor = merged.primaryColor || '#FF564E';
  const accentColor = merged.accentColor || '#008c7c';
  const highlightBg = merged.highlightBg || '#F4C456';

  const unsubscribeUrl = `${apiBase}/api/email/unsubscribe?email=${encodeURIComponent(
    recipientEmail || ''
  )}`;
  const privacyUrl = `${baseUrl}/privacy`;

  // Build Order Items Highlight Card (for orderVerified / orderPlaced)
  let orderItemsBlock = '';
  if (order && Array.isArray(order.items) && order.items.length > 0) {
    const showDownloads = templateKey === 'orderVerified' || order.isPaid || order.status === 'delivered';
    const rows = order.items
      .map((item, idx) => {
        const dlUrl = getDirectDownloadUrl(item.digitalFileUrl, baseUrl);
        const viewUrl = toAbsoluteUrl(item.digitalFileUrl, baseUrl);
        const imgUrl = toAbsoluteUrl(item.image, baseUrl);
        const itemPrice = `${currency} ${Number((item.price || 0) * (item.quantity || 1)).toFixed(2)}`;
        const buttons =
          showDownloads && item.digitalFileUrl
            ? `<div style="margin-top:8px;">
                 <a href="${escapeHtml(dlUrl)}" target="_blank" style="display:inline-block;background:${accentColor};color:#ffffff;text-decoration:none;font-size:12px;font-weight:bold;padding:8px 16px;border-radius:30px;margin:2px 4px 2px 0;">⬇ Download PDF</a>
                 <a href="${escapeHtml(viewUrl)}" target="_blank" style="display:inline-block;background:#1c283d;color:#ffffff;text-decoration:none;font-size:12px;font-weight:bold;padding:8px 16px;border-radius:30px;margin:2px 0;">↗ Open / View</a>
               </div>`
            : '';
        return `
          <tr>
            <td style="padding:10px 8px;border-bottom:1px solid rgba(28,40,61,0.12);vertical-align:top;">
              <table width="100%" cellspacing="0" cellpadding="0" role="presentation">
                <tr>
                  <td width="24" style="vertical-align:top;padding-right:6px;">
                    <span style="display:inline-block;width:20px;height:20px;line-height:20px;text-align:center;background:#1c283d;color:#ffffff;font-size:11px;font-weight:bold;border-radius:4px;">${idx + 1}</span>
                  </td>
                  ${
                    imgUrl
                      ? `<td width="52" style="vertical-align:top;padding-right:10px;"><img src="${escapeHtml(
                          imgUrl
                        )}" alt="${escapeHtml(item.name)}" width="48" height="48" style="display:block;border-radius:6px;background:#ffffff;object-fit:contain;border:1px solid rgba(0,0,0,0.08);" /></td>`
                      : ''
                  }
                  <td style="vertical-align:top;font-family:arial,'helvetica neue',helvetica,sans-serif;">
                    <div style="font-size:14px;font-weight:bold;color:#1c283d;line-height:18px;">${escapeHtml(
                      item.name
                    )}</div>
                    <div style="font-size:12px;color:#333333;margin-top:2px;">Qty: ${
                      item.quantity || 1
                    } &nbsp;•&nbsp; <strong>${escapeHtml(itemPrice)}</strong></div>
                    ${buttons}
                  </td>
                </tr>
              </table>
            </td>
          </tr>`;
      })
      .join('');

    const trxLine = order.manualPayment?.transactionId
      ? `<div style="font-size:12px;color:#1c283d;margin-top:6px;">Method: <strong>${escapeHtml(
          String(order.paymentMethod || '').toUpperCase()
        )}</strong> &nbsp;|&nbsp; TrxID: <strong style="font-family:monospace;">${escapeHtml(
          order.manualPayment.transactionId
        )}</strong></div>`
      : '';

    orderItemsBlock = `
      <tr>
        <td align="left" style="padding:10px 20px 28px;Margin:0;background-color:${bodyBg};">
          <table cellpadding="0" cellspacing="0" width="100%" bgcolor="${highlightBg}" style="border-collapse:collapse;background-color:${highlightBg};border:4px solid #ffffff;border-radius:12px;" role="presentation">
            <tr>
              <td align="center" style="padding:18px 18px 8px;">
                <div style="font-family:Changa,arial,sans-serif;font-size:24px;font-weight:800;color:${primaryColor};letter-spacing:0.5px;line-height:26px;">${highlightTitle}</div>
                <div style="font-family:arial,sans-serif;font-size:13px;font-weight:bold;color:#1c283d;margin-top:2px;">Order #${escapeHtml(
                  vars.orderId
                )} &nbsp;•&nbsp; ${highlightSubtitle}</div>
                ${trxLine}
              </td>
            </tr>
            <tr>
              <td style="padding:6px 14px 10px;">
                <table cellpadding="0" cellspacing="0" width="100%" bgcolor="#ffffff" style="border-collapse:collapse;background-color:#ffffff;border-radius:8px;padding:6px;" role="presentation">
                  ${rows}
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:8px 18px 18px;">
                <div style="font-family:arial,sans-serif;font-size:14px;color:#1c283d;margin-bottom:10px;">Total Paid: <strong>${escapeHtml(
                  vars.totalPrice
                )}</strong></div>
                <a href="${escapeHtml(
                  vars.portalUrl
                )}" target="_blank" style="display:inline-block;background:${accentColor};color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:12px 28px;border-radius:30px;font-family:arial,sans-serif;">${ctaText}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  }

  // Build Featured Product Card (for newProduct)
  let productSpotlightBlock = '';
  if (!order && templateKey === 'newProduct' && product) {
    const pImg = toAbsoluteUrl(product.images?.[0] || product.image || '', baseUrl);
    const oldP = Number(product.oldPrice || product.price || 0);
    const finalP = Number(product.discount ? product.price * (1 - product.discount / 100) : product.price || 0);
    const shortDesc = escapeHtml(String(product.description || '').slice(0, 140));
    productSpotlightBlock = `
      <tr>
        <td align="left" style="padding:10px 20px 28px;Margin:0;background-color:${bodyBg};">
          <table cellpadding="0" cellspacing="0" width="100%" bgcolor="${highlightBg}" style="border-collapse:collapse;background-color:${highlightBg};border:4px solid #ffffff;border-radius:12px;" role="presentation">
            <tr>
              <td align="center" style="padding:20px 20px 10px;">
                <div style="font-family:Changa,arial,sans-serif;font-size:26px;font-weight:800;color:${primaryColor};line-height:28px;">${highlightTitle}</div>
                <div style="font-family:arial,sans-serif;font-size:12px;font-weight:bold;color:#1c283d;letter-spacing:1px;margin-top:4px;">${highlightSubtitle}</div>
              </td>
            </tr>
            ${
              pImg
                ? `<tr><td align="center" style="padding:8px 20px;"><img src="${escapeHtml(
                    pImg
                  )}" alt="${escapeHtml(product.name)}" width="240" style="display:block;max-width:100%;height:auto;border-radius:10px;background:#ffffff;border:2px solid #ffffff;" /></td></tr>`
                : ''
            }
            <tr>
              <td align="center" style="padding:10px 24px 20px;font-family:arial,sans-serif;">
                <div style="font-size:18px;font-weight:bold;color:#1c283d;margin-bottom:6px;">${escapeHtml(
                  product.name
                )}</div>
                ${shortDesc ? `<div style="font-size:13px;color:#333333;line-height:19px;margin-bottom:10px;">${shortDesc}${String(product.description || '').length > 140 ? '…' : ''}</div>` : ''}
                <div style="margin-bottom:14px;">
                  <span style="font-size:22px;font-weight:bold;color:${primaryColor};">${escapeHtml(
                    `${currency} ${finalP.toFixed(2)}`
                  )}</span>
                  ${
                    oldP > finalP
                      ? `<span style="font-size:14px;color:#555555;text-decoration:line-through;margin-left:8px;">${escapeHtml(
                          `${currency} ${oldP.toFixed(2)}`
                        )}</span>`
                      : ''
                  }
                  ${
                    product.discount > 0
                      ? `<span style="display:inline-block;background:${primaryColor};color:#ffffff;font-size:11px;font-weight:bold;padding:3px 8px;border-radius:20px;margin-left:6px;">-${product.discount}%</span>`
                      : ''
                  }
                </div>
                <a href="${escapeHtml(
                  vars.productUrl
                )}" target="_blank" style="display:inline-block;background:${accentColor};color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:13px 32px;border-radius:30px;">${ctaText}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  }

  // Build Generic Highlight Promo Card (for customPromo or preview)
  let promoBoxBlock = '';
  if (!order && !productSpotlightBlock && (highlightTitle || highlightSubtitle)) {
    promoBoxBlock = `
      <tr>
        <td align="left" style="padding:10px 20px 28px;Margin:0;background-color:${bodyBg};">
          <table cellpadding="0" cellspacing="0" width="100%" bgcolor="${highlightBg}" style="border-collapse:collapse;background-color:${highlightBg};border:4px solid #ffffff;border-radius:12px;" role="presentation">
            <tr>
              <td align="center" style="padding:24px 20px;">
                <div style="font-family:Changa,arial,sans-serif;font-size:28px;font-weight:800;color:${primaryColor};line-height:30px;">${highlightTitle}</div>
                <div style="font-family:arial,sans-serif;font-size:16px;font-weight:bold;color:#1c283d;margin:10px 0 18px;letter-spacing:0.5px;">${highlightSubtitle}</div>
                <a href="${escapeHtml(
                  ctaUrl
                )}" target="_blank" style="display:inline-block;background:${accentColor};color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:13px 32px;border-radius:30px;">${ctaText}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  }

  const socialItems = [
    settings?.socialFacebook
      ? `<td style="padding:0 8px;"><a href="${escapeHtml(
          settings.socialFacebook
        )}" target="_blank"><img src="https://ednribl.stripocdn.email/content/assets/img/social-icons/logo-white/facebook-logo-white.png" alt="Facebook" width="28" height="28" style="display:block;border:0;" /></a></td>`
      : '',
    settings?.socialInstagram
      ? `<td style="padding:0 8px;"><a href="${escapeHtml(
          settings.socialInstagram
        )}" target="_blank"><img src="https://ednribl.stripocdn.email/content/assets/img/social-icons/logo-white/instagram-logo-white.png" alt="Instagram" width="28" height="28" style="display:block;border:0;" /></a></td>`
      : '',
    settings?.socialYoutube
      ? `<td style="padding:0 8px;"><a href="${escapeHtml(
          settings.socialYoutube
        )}" target="_blank"><img src="https://ednribl.stripocdn.email/content/assets/img/social-icons/logo-white/youtube-logo-white.png" alt="YouTube" width="28" height="28" style="display:block;border:0;" /></a></td>`
      : '',
    settings?.socialTwitter
      ? `<td style="padding:0 8px;"><a href="${escapeHtml(
          settings.socialTwitter
        )}" target="_blank"><img src="https://ednribl.stripocdn.email/content/assets/img/social-icons/logo-white/x-logo-white.png" alt="Website" width="28" height="28" style="display:block;border:0;" /></a></td>`
      : '',
  ].filter(Boolean).join('');

  const html = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html dir="ltr" xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
  <meta charset="UTF-8" />
  <meta content="width=device-width, initial-scale=1" name="viewport" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>${escapeHtml(subject)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Changa:wght@500;700;800&display=swap" rel="stylesheet" />
  <style type="text/css">
    @media only screen and (max-width:600px) {
      .es-content-body, .es-footer-body { width:100% !important; max-width:600px !important; }
      .adapt-img { width:100% !important; height:auto !important; }
      .es-headline { font-size:28px !important; line-height:32px !important; }
    }
  </style>
</head>
<body style="width:100%;height:100%;font-family:arial,'helvetica neue',helvetica,sans-serif;padding:0;Margin:0;background-color:${outerBg};">
  <div style="background-color:${outerBg};padding:20px 10px;">
    <table width="100%" cellspacing="0" cellpadding="0" role="none" style="border-collapse:collapse;">
      <tr>
        <td align="center">
          <table cellspacing="0" cellpadding="0" bgcolor="${bodyBg}" align="center" class="es-content-body" style="border-collapse:collapse;background-color:${bodyBg};width:600px;max-width:600px;border-radius:12px;overflow:hidden;" role="none">
            <!-- Header Bar -->
            <tr>
              <td align="center" bgcolor="${headerBg}" style="padding:20px;background-color:${headerBg};">
                <a href="${escapeHtml(baseUrl)}" target="_blank" style="text-decoration:none;">
                  ${
                    logoUrl
                      ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(
                          storeName
                        )}" height="40" style="display:block;height:40px;width:auto;border:0;margin:0 auto;" />`
                      : `<span style="font-family:Changa,arial,sans-serif;font-size:24px;font-weight:800;color:#ffffff;">${escapeHtml(
                          storeName
                        )}</span>`
                  }
                </a>
              </td>
            </tr>
            ${
              heroBannerUrl
                ? `<tr><td align="center" style="padding:0;font-size:0px;"><img src="${escapeHtml(
                    heroBannerUrl
                  )}" alt="${escapeHtml(storeName)}" width="600" class="adapt-img" style="display:block;width:100%;max-width:600px;height:auto;border:0;" /></td></tr>`
                : ''
            }
            <!-- Main Message Body -->
            <tr>
              <td align="center" bgcolor="${bodyBg}" style="padding:32px 26px 18px;background-color:${bodyBg};">
                <h1 class="es-headline" style="Margin:0;font-family:Changa,sans-serif;font-size:36px;font-weight:800;line-height:40px;color:${primaryColor};">${headlinePrimary}</h1>
                <h1 class="es-headline" style="Margin:0;font-family:Changa,sans-serif;font-size:36px;font-weight:800;line-height:40px;color:${accentColor};">${headlineSecondary}</h1>
                <p style="Margin:18px 0 22px;font-family:arial,'helvetica neue',helvetica,sans-serif;line-height:23px;color:#333333;font-size:15px;">${bodyText}</p>
                <a href="${escapeHtml(
                  ctaUrl
                )}" target="_blank" style="display:inline-block;background:${accentColor};color:#FFFFFF;font-size:14px;font-weight:bold;padding:14px 34px;border-radius:30px;text-decoration:none;font-family:arial,sans-serif;">${ctaText}</a>
              </td>
            </tr>
            ${orderItemsBlock}
            ${productSpotlightBlock}
            ${promoBoxBlock}
            <!-- Footer -->
            <tr>
              <td align="center" bgcolor="${outerBg}" style="padding:26px 20px;background-color:${outerBg};" class="es-footer-body">
                <div style="font-family:Changa,arial,sans-serif;font-size:18px;font-weight:700;color:#ffffff;margin-bottom:12px;">${escapeHtml(
                  storeName
                )}</div>
                ${
                  socialItems
                    ? `<table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 auto 14px;"><tr>${socialItems}</tr></table>`
                    : ''
                }
                ${
                  settings?.storeWhatsapp
                    ? `<div style="margin:0 auto 14px;"><a href="${escapeHtml(
                        settings.storeWhatsapp
                      )}" target="_blank" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;font-size:12px;font-weight:bold;padding:8px 18px;border-radius:30px;font-family:arial,sans-serif;">Chat on WhatsApp</a></div>`
                    : ''
                }
                <p style="Margin:0 0 8px;font-family:arial,sans-serif;font-size:12px;line-height:18px;color:#E2E8F0;">${footerNote}</p>
                <p style="Margin:0;font-family:arial,sans-serif;font-size:12px;line-height:18px;color:#CBD5E1;">
                  <a href="${escapeHtml(privacyUrl)}" target="_blank" style="color:${primaryColor};text-decoration:underline;">Privacy Policy</a>
                  &nbsp;•&nbsp;
                  <a href="${escapeHtml(unsubscribeUrl)}" target="_blank" style="color:${primaryColor};text-decoration:underline;">Unsubscribe</a>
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
  )}\n\n${interpolate(merged.bodyText, vars)}\n\n${interpolate(merged.ctaText, vars)}: ${ctaUrl}`;

  return { subject, html, text };
}

/**
 * Send a branded email and log outcome in EmailLog.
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
}) {
  const activeSettings = settings || (await SiteSetting.findOne()) || {};
  const normalizedTo = String(to || '').trim().toLowerCase();
  if (!normalizedTo || !/^\S+@\S+\.\S+$/.test(normalizedTo)) {
    throw new Error('Invalid recipient email address');
  }

  try {
    const { transporter, cfg } = createTransporter(activeSettings);
    const info = await transporter.sendMail({
      from: `"${cfg.fromName}" <${cfg.user}>`,
      to: normalizedTo,
      replyTo: cfg.replyTo || cfg.user,
      subject,
      html,
      text,
    });

    await EmailLog.create({
      recipient: normalizedTo,
      recipientName,
      subject,
      templateKey,
      ...(orderId ? { orderId } : {}),
      status: 'sent',
      messageId: info.messageId || '',
    }).catch(() => {});

    return { success: true, messageId: info.messageId };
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
 * Send Order Payment Verified & Digital Product Delivery Email.
 */
export async function sendOrderVerifiedEmail(order, { force = false } = {}) {
  const settings = (await SiteSetting.findOne()) || {};
  if (!force && (settings.emailEnabled === false || settings.autoEmailOnVerify === false)) {
    return { skipped: true, reason: 'Auto-email disabled' };
  }
  if (!force && order.deliveryEmailSentAt) {
    return { skipped: true, reason: 'Already sent' };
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

  await saveCustomerEmail({ email: recipient, name: recipientName, source: order.isGuest ? 'guest_order' : 'user_order' });

  const templates = getMergedTemplates(settings);
  const { subject, html, text } = renderBrandedEmailHtml({
    templateKey: 'orderVerified',
    template: templates.orderVerified,
    settings,
    variables: { customerName: recipientName },
    order,
    recipientEmail: recipient,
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
  });

  order.deliveryEmailSentAt = new Date();
  await order.save().catch(() => {});
  return result;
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

  const templates = getMergedTemplates(settings);
  const { subject, html, text } = renderBrandedEmailHtml({
    templateKey: 'orderPlaced',
    template: templates.orderPlaced,
    settings,
    variables: { customerName: recipientName },
    order,
    recipientEmail: recipient,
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
  });

  order.orderPlacedEmailSentAt = new Date();
  await order.save().catch(() => {});
  return result;
}

/**
 * Collect and deduplicate ALL customer emails from:
 * - Registered Users
 * - Guest Orders
 * - Newsletter Subscribers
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
    Order.find({ guestEmail: { $exists: true, $ne: '' } })
      .select('guestEmail shippingAddress createdAt')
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
    upsert(o.guestEmail, {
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
