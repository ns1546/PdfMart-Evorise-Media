import SiteSetting from '../models/SiteSetting.js';
import Subscriber from '../models/Subscriber.js';
import EmailLog from '../models/EmailLog.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import {
  DEFAULT_EMAIL_TEMPLATES,
  getMergedTemplates,
  resolveSmtpConfig,
  getActiveEmailTransport,
  renderBrandedEmailHtml,
  sendBrandedEmail,
  sendOrderVerifiedEmail,
  collectAllCustomerEmails,
  saveCustomerEmail,
} from '../services/emailService.js';

const getOrCreateSettings = async () => {
  let settings = await SiteSetting.findOne();
  if (!settings) settings = await SiteSetting.create({});
  return settings;
};

// @desc    Get email engine overview (SMTP status, templates, customer emails, logs)
// @route   GET /api/admin/email/overview
// @access  Private/Admin
export const getEmailOverview = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const smtpCfg = resolveSmtpConfig(settings);
    const [contacts, logs, sentCount, failedCount] = await Promise.all([
      collectAllCustomerEmails(),
      EmailLog.find().sort({ createdAt: -1 }).limit(100).lean(),
      EmailLog.countDocuments({ status: 'sent' }),
      EmailLog.countDocuments({ status: 'failed' }),
    ]);

    res.json({
      success: true,
      emailSettings: {
        emailEnabled: settings.emailEnabled !== false,
        smtpHost: smtpCfg.host,
        smtpPort: smtpCfg.port,
        smtpSecure: smtpCfg.secure,
        smtpUser: smtpCfg.user,
        smtpPassConfigured: Boolean(smtpCfg.pass),
        smtpPassMasked: smtpCfg.pass ? '••••••••••••' : '',
        emailFromName: smtpCfg.fromName,
        emailReplyTo: smtpCfg.replyTo,
        autoEmailOnVerify: settings.autoEmailOnVerify !== false,
        autoEmailOnOrderPlaced: Boolean(settings.autoEmailOnOrderPlaced),
        autoEmailAdminOnOrder: settings.autoEmailAdminOnOrder !== false,
        adminNotificationEmail: settings.adminNotificationEmail || '',
        emailWebhookUrl: smtpCfg.webhookUrl || '',
        emailWebhookSecretConfigured: Boolean(smtpCfg.webhookSecret),
        emailWebhookSecretMasked: smtpCfg.webhookSecret ? '••••••••' : '',
        brevoApiKeyConfigured: Boolean(smtpCfg.brevoApiKey),
        brevoApiKeyMasked: smtpCfg.brevoApiKey ? '••••••••••••' : '',
        resendApiKeyConfigured: Boolean(smtpCfg.resendApiKey),
        resendApiKeyMasked: smtpCfg.resendApiKey ? '••••••••••••' : '',
        activeTransport: getActiveEmailTransport(settings),
      },
      templates: getMergedTemplates(settings),
      contacts,
      logs,
      stats: {
        totalContacts: contacts.filter((c) => !c.unsubscribed).length,
        totalAllContacts: contacts.length,
        unsubscribedCount: contacts.filter((c) => c.unsubscribed).length,
        sentCount,
        failedCount,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to load email overview' });
  }
};

// @desc    Update SMTP settings and email templates
// @route   PUT /api/admin/email/settings
// @access  Private/Admin
export const updateEmailSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const {
      emailEnabled,
      smtpHost,
      smtpPort,
      smtpSecure,
      smtpUser,
      smtpPass,
      emailFromName,
      emailReplyTo,
      autoEmailOnVerify,
      autoEmailOnOrderPlaced,
      autoEmailAdminOnOrder,
      adminNotificationEmail,
      emailWebhookUrl,
      emailWebhookSecret,
      brevoApiKey,
      resendApiKey,
      emailTemplates,
    } = req.body;

    if (emailEnabled !== undefined) settings.emailEnabled = Boolean(emailEnabled);
    if (smtpHost !== undefined) settings.smtpHost = String(smtpHost).trim();
    if (smtpPort !== undefined) settings.smtpPort = Number(smtpPort) || 465;
    if (smtpSecure !== undefined) settings.smtpSecure = Boolean(smtpSecure);
    if (smtpUser !== undefined) settings.smtpUser = String(smtpUser).trim();
    if (smtpPass !== undefined && String(smtpPass).trim() !== '' && !String(smtpPass).includes('••')) {
      settings.smtpPass = String(smtpPass).replace(/\s+/g, '');
    }
    if (emailFromName !== undefined) settings.emailFromName = String(emailFromName).trim();
    if (emailReplyTo !== undefined) settings.emailReplyTo = String(emailReplyTo).trim();
    if (autoEmailOnVerify !== undefined) settings.autoEmailOnVerify = Boolean(autoEmailOnVerify);
    if (autoEmailOnOrderPlaced !== undefined) {
      settings.autoEmailOnOrderPlaced = Boolean(autoEmailOnOrderPlaced);
    }
    if (autoEmailAdminOnOrder !== undefined) {
      settings.autoEmailAdminOnOrder = Boolean(autoEmailAdminOnOrder);
    }
    if (adminNotificationEmail !== undefined) {
      settings.adminNotificationEmail = String(adminNotificationEmail).trim();
    }
    if (emailWebhookUrl !== undefined) {
      settings.emailWebhookUrl = String(emailWebhookUrl).trim();
    }
    if (
      emailWebhookSecret !== undefined &&
      !String(emailWebhookSecret).includes('••')
    ) {
      settings.emailWebhookSecret = String(emailWebhookSecret).trim();
    }
    if (brevoApiKey !== undefined && !String(brevoApiKey).includes('••')) {
      settings.brevoApiKey = String(brevoApiKey).trim();
    }
    if (resendApiKey !== undefined && !String(resendApiKey).includes('••')) {
      settings.resendApiKey = String(resendApiKey).trim();
    }

    if (emailTemplates && typeof emailTemplates === 'object') {
      const current = getMergedTemplates(settings);
      for (const key of Object.keys(DEFAULT_EMAIL_TEMPLATES)) {
        if (emailTemplates[key] && typeof emailTemplates[key] === 'object') {
          current[key] = { ...current[key], ...emailTemplates[key] };
        }
      }
      settings.emailTemplates = current;
      settings.markModified('emailTemplates');
    }

    await settings.save();
    res.json({
      success: true,
      message: 'Email engine settings & templates saved!',
      templates: getMergedTemplates(settings),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to save email settings' });
  }
};

// @desc    Render live HTML preview of any email template
// @route   POST /api/admin/email/preview
// @access  Private/Admin
export const previewEmailTemplate = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const { templateKey = 'orderVerified', template, productId, couponCode } = req.body;
    const templates = getMergedTemplates(settings);
    const activeTpl = template || templates[templateKey] || DEFAULT_EMAIL_TEMPLATES.orderVerified;

    let product = null;
    if (productId) {
      product = await Product.findById(productId).lean().catch(() => null);
    }

    let sampleOrder = null;
    if (templateKey === 'orderVerified' || templateKey === 'orderPlaced') {
      sampleOrder = {
        _id: '67a1b2c3d4e5f60000123456',
        totalPrice: 299,
        paymentMethod: 'bkash',
        isPaid: templateKey === 'orderVerified',
        status: templateKey === 'orderVerified' ? 'delivered' : 'pending',
        guestAccessToken: 'demo-token',
        manualPayment: { transactionId: 'BL94X72M1P' },
        items: [
          {
            name: 'IELTS & Academic Writing Band 8+ Master Pack (PDF)',
            image: settings.storeLogoUrl || '',
            price: 299,
            quantity: 1,
            productType: 'digital',
            digitalFileUrl: 'https://pdfmart.evorisemedia.com/orders',
          },
        ],
      };
    }

    const rendered = renderBrandedEmailHtml({
      templateKey,
      template: activeTpl,
      settings,
      variables: {
        customerName: 'Mahmudul Hasan',
        ...(couponCode ? { couponCode } : {}),
      },
      order: sampleOrder,
      product,
      recipientEmail: 'customer@example.com',
    });

    res.json({ success: true, ...rendered });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to render preview' });
  }
};

// @desc    Send a test email to verify Gmail App Password / SMTP works
// @route   POST /api/admin/email/test
// @access  Private/Admin
export const sendTestEmail = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const { to, templateKey = 'orderVerified' } = req.body;
    if (!to) return res.status(400).json({ message: 'Please enter a test recipient email address' });

    const templates = getMergedTemplates(settings);
    const tpl = templates[templateKey] || templates.orderVerified;
    const sampleOrder =
      templateKey === 'orderVerified' || templateKey === 'orderPlaced'
        ? {
            _id: '67a1b2c3d4e5f60000123456',
            totalPrice: 299,
            paymentMethod: 'bkash',
            isPaid: templateKey === 'orderVerified',
            status: templateKey === 'orderVerified' ? 'delivered' : 'pending',
            guestAccessToken: 'test-token',
            manualPayment: { transactionId: 'TEST12345' },
            items: [
              {
                name: 'Sample PDF Resource (Test Email)',
                image: settings.storeLogoUrl || '',
                price: 299,
                quantity: 1,
                productType: 'digital',
                digitalFileUrl: 'https://pdfmart.evorisemedia.com/orders',
              },
            ],
          }
        : null;

    const useCid = getActiveEmailTransport(settings) === 'smtp';
    const { subject, html, text } = renderBrandedEmailHtml({
      templateKey,
      template: tpl,
      settings,
      variables: { customerName: 'Admin Tester' },
      order: sampleOrder,
      recipientEmail: to,
      useCidLogo: useCid,
    });

    const result = await sendBrandedEmail({
      to,
      recipientName: 'Admin Tester',
      subject,
      html,
      text,
      templateKey: `test_${templateKey}`,
      settings,
      includeCidLogo: useCid,
    });

    res.json({ success: true, message: `Test email sent to ${to}!`, messageId: result.messageId });
  } catch (error) {
    res.status(500).json({ message: error.message || 'SMTP test failed. Check Gmail & App Password.' });
  }
};

// @desc    Manually send/resend order delivery email from Admin Orders
// @route   POST /api/admin/email/send-order/:orderId
// @access  Private/Admin
export const sendOrderDeliveryEmailManual = async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId).populate('user', 'name email');
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const result = await sendOrderVerifiedEmail(order, { force: true });
    if (result?.skipped) {
      return res.status(400).json({ message: result.reason || 'Email skipped' });
    }
    const msg = result?.hasDummyPdf
      ? 'Email sent! Note: This product still uses a placeholder dummy.pdf — please upload your real PDF or link in Admin → Products.'
      : result?.attachedCount > 0
      ? `Delivery email sent with ${result.attachedCount} PDF file(s) attached!`
      : 'Delivery email sent to customer!';
    res.json({ success: true, message: msg, hasDummyPdf: Boolean(result?.hasDummyPdf) });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to send delivery email' });
  }
};

// @desc    Send campaign (New Product or Custom Promo) to saved customers
// @route   POST /api/admin/email/campaign
// @access  Private/Admin
export const sendEmailCampaign = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const {
      templateKey = 'newProduct',
      templateOverride,
      productId,
      couponCode,
      audience = 'all', // 'all' | 'buyers' | 'subscribers' | 'selected'
      selectedEmails = [],
    } = req.body;

    const templates = getMergedTemplates(settings);
    const activeTpl = {
      ...(templates[templateKey] || templates.newProduct),
      ...(templateOverride || {}),
    };

    let product = null;
    if (productId) {
      product = await Product.findById(productId).lean().catch(() => null);
    }

    const allContacts = await collectAllCustomerEmails();
    let targets = allContacts.filter((c) => !c.unsubscribed);

    if (audience === 'buyers') {
      targets = targets.filter(
        (c) => c.sources.includes('guest_order') || c.sources.includes('user_order') || c.ordersCount > 0
      );
    } else if (audience === 'subscribers') {
      targets = targets.filter((c) => c.sources.includes('newsletter'));
    } else if (audience === 'selected') {
      const wanted = new Set(
        (Array.isArray(selectedEmails) ? selectedEmails : []).map((e) => String(e).trim().toLowerCase())
      );
      targets = allContacts.filter((c) => wanted.has(c.email));
      // Also allow ad-hoc manually typed emails not yet in DB
      wanted.forEach((email) => {
        if (!targets.some((t) => t.email === email) && /^\S+@\S+\.\S+$/.test(email)) {
          targets.push({ email, name: 'Valued Customer' });
        }
      });
    }

    if (targets.length === 0) {
      return res.status(400).json({ message: 'No recipient emails found for this audience.' });
    }

    let sent = 0;
    let failed = 0;
    const errors = [];

    for (const contact of targets) {
      try {
        const { subject, html, text } = renderBrandedEmailHtml({
          templateKey,
          template: activeTpl,
          settings,
          variables: {
            customerName: contact.name || 'Valued Customer',
            ...(couponCode ? { couponCode } : {}),
          },
          product,
          recipientEmail: contact.email,
          useCidLogo: true,
        });

        await sendBrandedEmail({
          to: contact.email,
          recipientName: contact.name || '',
          subject,
          html,
          text,
          templateKey,
          settings,
          includeCidLogo: true,
        });
        sent += 1;
      } catch (err) {
        failed += 1;
        if (errors.length < 5) errors.push(`${contact.email}: ${err.message}`);
      }
    }

    res.json({
      success: true,
      message: `Campaign finished: ${sent} sent, ${failed} failed (of ${targets.length} total).`,
      sent,
      failed,
      total: targets.length,
      errors,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Campaign send failed' });
  }
};

// @desc    Manually add a customer email to the saved email list
// @route   POST /api/admin/email/contacts
// @access  Private/Admin
export const addEmailContact = async (req, res) => {
  try {
    const { email, name = '' } = req.body;
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized || !/^\S+@\S+\.\S+$/.test(normalized)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    await saveCustomerEmail({ email: normalized, name, source: 'manual' });
    res.json({ success: true, message: `${normalized} saved to customer email list.` });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to add contact' });
  }
};

// @desc    Remove / delete a saved subscriber email
// @route   DELETE /api/admin/email/contacts/:email
// @access  Private/Admin
export const deleteEmailContact = async (req, res) => {
  try {
    const normalized = decodeURIComponent(req.params.email || '').trim().toLowerCase();
    await Subscriber.findOneAndDelete({ email: normalized });
    res.json({ success: true, message: `${normalized} removed from saved subscribers.` });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to delete contact' });
  }
};

// @desc    Public one-click unsubscribe link from emails
// @route   GET /api/email/unsubscribe
// @access  Public
export const publicUnsubscribe = async (req, res) => {
  try {
    const email = String(req.query.email || '').trim().toLowerCase();
    if (email && /^\S+@\S+\.\S+$/.test(email)) {
      await Subscriber.findOneAndUpdate(
        { email },
        { $set: { unsubscribed: true, email } },
        { upsert: true }
      );
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!DOCTYPE html>
      <html><head><title>Unsubscribed — PDFMart</title><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
      <body style="font-family:Arial,sans-serif;background:#213049;color:#fff;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:16px;">
        <div style="background:#f4ece7;color:#1c283d;max-width:440px;width:100%;padding:32px;border-radius:14px;text-align:center;">
          <h2 style="margin:0 0 10px;color:#008c7c;">You Are Unsubscribed</h2>
          <p style="font-size:14px;line-height:1.6;">We will no longer send promotional emails to <strong>${email || 'your email'}</strong>. Important order delivery emails will still be sent if you purchase.</p>
          <a href="https://pdfmart.evorisemedia.com" style="display:inline-block;margin-top:14px;padding:12px 24px;background:#008c7c;color:#fff;text-decoration:none;border-radius:30px;font-weight:bold;font-size:14px;">Back to PDFMart</a>
        </div>
      </body></html>`);
  } catch {
    res.status(500).send('Unable to unsubscribe right now.');
  }
};
