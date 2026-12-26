import { useState, useEffect, useMemo } from "react";
import { emailAPI, adminAPI } from "../services/api";
import { toast } from "react-toastify";
import {
  Mail,
  Send,
  Settings,
  Palette,
  Users,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Download,
  Plus,
  Trash2,
  Monitor,
  Smartphone,
  Sparkles,
} from "lucide-react";

const TEMPLATE_META = [
  { key: "orderVerified", label: "Payment Verified & PDF Delivery", badge: "Auto on Verify" },
  { key: "orderPlaced", label: "Order Received Confirmation", badge: "Optional Auto" },
  { key: "newProduct", label: "New Product Launch", badge: "Campaign" },
  { key: "customPromo", label: "Festival / Promo Offer", badge: "Campaign" },
];

export default function AdminEmailPanel() {
  const [subTab, setSubTab] = useState("smtp"); // smtp | templates | campaign | contacts
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [emailSettings, setEmailSettings] = useState({
    emailEnabled: true,
    smtpHost: "smtp.gmail.com",
    smtpPort: 465,
    smtpSecure: true,
    smtpUser: "",
    smtpPass: "",
    smtpPassConfigured: false,
    emailFromName: "PDFMart",
    emailReplyTo: "support@evorisemedia.com",
    autoEmailOnVerify: true,
    autoEmailOnOrderPlaced: false,
    autoEmailAdminOnOrder: true,
    adminNotificationEmail: "",
    emailWebhookUrl: "",
    emailWebhookSecret: "",
    brevoApiKey: "",
    resendApiKey: "",
    activeTransport: "smtp",
  });
  const [showAppsScriptHelp, setShowAppsScriptHelp] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [templates, setTemplates] = useState({});
  const [selectedTpl, setSelectedTpl] = useState("orderVerified");

  const [contacts, setContacts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    totalContacts: 0,
    totalAllContacts: 0,
    unsubscribedCount: 0,
    sentCount: 0,
    failedCount: 0,
  });

  // Preview state
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewSubject, setPreviewSubject] = useState("");
  const [previewMode, setPreviewMode] = useState("desktop");
  const [previewLoading, setPreviewLoading] = useState(false);

  // Test email state
  const [testEmail, setTestEmail] = useState("");
  const [sendingTest, setSendingTest] = useState(false);

  // Campaign state
  const [products, setProducts] = useState([]);
  const [campaignTpl, setCampaignTpl] = useState("newProduct");
  const [campaignProductId, setCampaignProductId] = useState("");
  const [campaignCoupon, setCampaignCoupon] = useState("EVORISE10");
  const [campaignAudience, setCampaignAudience] = useState("all");
  const [selectedEmails, setSelectedEmails] = useState([]);
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [campaignPreviewHtml, setCampaignPreviewHtml] = useState("");

  // Contacts management
  const [contactSearch, setContactSearch] = useState("");
  const [newContactEmail, setNewContactEmail] = useState("");
  const [newContactName, setNewContactName] = useState("");

  const loadOverview = async () => {
    setLoading(true);
    try {
      const [ovRes, prodRes] = await Promise.all([
        emailAPI.getOverview(),
        adminAPI.getProducts({ limit: 100 }).catch(() => ({ data: { products: [] } })),
      ]);
      const data = ovRes.data || {};
      if (data.emailSettings) {
        setEmailSettings((prev) => ({
          ...prev,
          ...data.emailSettings,
          smtpPass: data.emailSettings.smtpPassConfigured ? "••••••••••••" : "",
        }));
      }
      setTemplates(data.templates || {});
      setContacts(data.contacts || []);
      setLogs(data.logs || []);
      if (data.stats) setStats(data.stats);
      setProducts(prodRes.data?.products || []);
      if (!campaignProductId && prodRes.data?.products?.length > 0) {
        setCampaignProductId(prodRes.data.products[0]._id);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load email engine");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const refreshTemplatePreview = async (tplKey = selectedTpl, tplObj = templates[selectedTpl]) => {
    setPreviewLoading(true);
    try {
      const res = await emailAPI.previewTemplate({
        templateKey: tplKey,
        template: tplObj,
      });
      setPreviewHtml(res.data?.html || "");
      setPreviewSubject(res.data?.subject || "");
    } catch {
      // ignore
    } finally {
      setPreviewLoading(false);
    }
  };

  useEffect(() => {
    if (subTab === "templates" && templates[selectedTpl]) {
      refreshTemplatePreview(selectedTpl, templates[selectedTpl]);
    }
  }, [subTab, selectedTpl]);

  useEffect(() => {
    if (subTab === "campaign" && templates[campaignTpl]) {
      emailAPI
        .previewTemplate({
          templateKey: campaignTpl,
          template: templates[campaignTpl],
          productId: campaignProductId || undefined,
          couponCode: campaignCoupon,
        })
        .then((res) => setCampaignPreviewHtml(res.data?.html || ""))
        .catch(() => {});
    }
  }, [subTab, campaignTpl, campaignProductId, campaignCoupon, templates]);

  const handleSaveSettings = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await emailAPI.saveSettings({
        ...emailSettings,
        emailTemplates: templates,
      });
      if (res.data?.templates) setTemplates(res.data.templates);
      toast.success("Email engine settings & templates saved!");
      await loadOverview();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async (e) => {
    e.preventDefault();
    if (!testEmail.trim()) return toast.error("Enter a recipient email address");
    setSendingTest(true);
    try {
      await emailAPI.saveSettings({ ...emailSettings, emailTemplates: templates });
      const res = await emailAPI.sendTest({ to: testEmail.trim(), templateKey: selectedTpl });
      toast.success(res.data?.message || "Test email sent!");
      await loadOverview();
    } catch (err) {
      toast.error(err.response?.data?.message || "Test email failed");
    } finally {
      setSendingTest(false);
    }
  };

  const handleSendCampaign = async () => {
    if (campaignTpl === "newProduct" && !campaignProductId) {
      return toast.warning("Please select a product to announce!");
    }
    if (campaignAudience === "selected" && selectedEmails.length === 0) {
      return toast.warning("Select at least one customer email");
    }
    if (!window.confirm("Send this email campaign now?")) return;

    setSendingCampaign(true);
    try {
      const res = await emailAPI.sendCampaign({
        templateKey: campaignTpl,
        productId: campaignProductId || undefined,
        couponCode: campaignCoupon,
        audience: campaignAudience,
        selectedEmails,
      });
      toast.success(res.data?.message || "Campaign sent!");
      await loadOverview();
    } catch (err) {
      toast.error(err.response?.data?.message || "Campaign failed");
    } finally {
      setSendingCampaign(false);
    }
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    if (!newContactEmail.trim()) return;
    try {
      const res = await emailAPI.addContact({
        email: newContactEmail.trim(),
        name: newContactName.trim(),
      });
      toast.success(res.data?.message || "Contact saved");
      setNewContactEmail("");
      setNewContactName("");
      await loadOverview();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save contact");
    }
  };

  const handleDeleteContact = async (email) => {
    if (!window.confirm(`Remove ${email} from saved subscribers?`)) return;
    try {
      await emailAPI.deleteContact(email);
      toast.success("Removed");
      await loadOverview();
    } catch {
      toast.error("Failed to remove");
    }
  };

  const handleExportCsv = () => {
    const header = "Email,Name,Phone,Sources,Orders,Unsubscribed\n";
    const rows = contacts
      .map(
        (c) =>
          `"${c.email}","${(c.name || "").replace(/"/g, '""')}","${c.phone || ""}","${(
            c.sources || []
          ).join("|")}",${c.ordersCount || 0},${c.unsubscribed ? "Yes" : "No"}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pdfmart-customer-emails.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredContacts = useMemo(() => {
    if (!contactSearch.trim()) return contacts;
    const q = contactSearch.trim().toLowerCase();
    return contacts.filter(
      (c) =>
        c.email.includes(q) ||
        (c.name || "").toLowerCase().includes(q) ||
        (c.phone || "").includes(q)
    );
  }, [contacts, contactSearch]);

  const updateTplField = (field, value) => {
    setTemplates((prev) => ({
      ...prev,
      [selectedTpl]: {
        ...(prev[selectedTpl] || {}),
        [field]: value,
      },
    }));
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border p-12 text-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-600 mx-auto" />
      </div>
    );
  }

  const activeTpl = templates[selectedTpl] || {};

  return (
    <div className="space-y-6">
      {/* Header + Stats */}
      <div className="bg-white rounded-xl border p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Mail className="w-5 h-5 text-red-600" />
            Email Delivery Engine, Templates &amp; Campaigns
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Automatically deliver PDFs on payment verification, customize branded Gmail templates, and announce new products to all saved customers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
            Saved Emails: {stats.totalContacts}
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-bold text-blue-800">
            Sent: {stats.sentCount}
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-xs font-bold text-red-700">
            Failed: {stats.failedCount}
          </div>
          <button
            type="button"
            onClick={loadOverview}
            className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-800 flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "smtp", label: "SMTP Setup & Test", icon: Settings },
          { id: "templates", label: "Mail Templates & Preview", icon: Palette },
          { id: "campaign", label: "Send New Product / Campaign", icon: Sparkles },
          { id: "contacts", label: `Saved Emails (${stats.totalAllContacts}) & Logs`, icon: Users },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
                subTab === t.id
                  ? "bg-red-600 text-white shadow-sm"
                  : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ================= TAB 1: SMTP SETUP & TEST ================= */}
      {subTab === "smtp" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleSaveSettings} className="lg:col-span-2 bg-white rounded-xl border p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <h3 className="font-bold text-lg text-gray-900">Email Transport &amp; SMTP Setup</h3>
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                  emailSettings.activeTransport && emailSettings.activeTransport !== "smtp"
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {emailSettings.activeTransport && emailSettings.activeTransport !== "smtp"
                  ? `Ready (${String(emailSettings.activeTransport).toUpperCase()} HTTPS)`
                  : "SMTP Mode (Blocked on Render Free — Setup HTTPS Below)"}
              </span>
            </div>

            {/* HTTPS Relay Configuration (Top priority on Render Free Tier!) */}
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-amber-950">
                    HTTPS Email Relay (Required on Render Free Tier — Port 443 Never Blocked)
                  </h4>
                  <p className="text-xs text-amber-900 mt-0.5">
                    Render Free Tier blocks SMTP ports 465/587 (<code className="font-mono">Connection timeout</code>).
                    Active transport:{" "}
                    <span className="font-bold uppercase bg-white px-2 py-0.5 rounded border border-amber-300">
                      {emailSettings.activeTransport || "smtp"}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAppsScriptHelp((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-amber-900 hover:bg-black text-white text-xs font-bold"
                >
                  {showAppsScriptHelp ? "Hide Free Gmail Script" : "100% Free Gmail Script (60s Setup)"}
                </button>
              </div>

              {showAppsScriptHelp && (
                <div className="bg-white rounded-lg border border-amber-200 p-3 text-xs space-y-2">
                  <p className="font-semibold text-gray-800">
                    Send free from your own Gmail (contact.pdfmart@gmail.com) without Render blocking SMTP:
                  </p>
                  <ol className="list-decimal pl-5 space-y-1 text-gray-700">
                    <li>Open <strong>script.google.com</strong> logged in as your Gmail, click <strong>New Project</strong>.</li>
                    <li>Paste this code and click <strong>Deploy → New deployment → Web app</strong> (Execute as: <em>Me</em>, Who has access: <em>Anyone</em>):</li>
                  </ol>
                  <pre className="bg-slate-900 text-slate-100 p-2.5 rounded text-[11px] overflow-x-auto select-all">{`function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  if (d.secret && d.secret !== "PDFMART_SECRET") {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: "Bad secret" })).setMimeType(ContentService.MimeType.JSON);
  }
  GmailApp.sendEmail(d.to, d.subject, d.text || "Open HTML version", {
    htmlBody: d.html, name: d.fromName || "PDFMart", replyTo: d.replyTo || undefined
  });
  return ContentService.createTextOutput(JSON.stringify({ success: true, messageId: "gas-" + Date.now() })).setMimeType(ContentService.MimeType.JSON);
}`}</pre>
                  <p className="text-gray-600">
                    3. Copy the <strong>Web App URL</strong> (<code className="font-mono">https://script.google.com/macros/s/.../exec</code>), paste it below, and set Secret = <code className="font-mono">PDFMART_SECRET</code>.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Google Apps Script / HTTPS Webhook URL
                  </label>
                  <input
                    type="url"
                    value={emailSettings.emailWebhookUrl || ""}
                    onChange={(e) => setEmailSettings((p) => ({ ...p, emailWebhookUrl: e.target.value }))}
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="w-full border bg-white rounded-lg px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Webhook Secret (optional)
                  </label>
                  <input
                    type="password"
                    value={emailSettings.emailWebhookSecret || ""}
                    onChange={(e) => setEmailSettings((p) => ({ ...p, emailWebhookSecret: e.target.value }))}
                    placeholder={emailSettings.emailWebhookSecretConfigured ? "•••••••• (configured)" : "PDFMART_SECRET"}
                    className="w-full border bg-white rounded-lg px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    OR Brevo API Key (300 free emails/day)
                  </label>
                  <input
                    type="password"
                    value={emailSettings.brevoApiKey || ""}
                    onChange={(e) => setEmailSettings((p) => ({ ...p, brevoApiKey: e.target.value }))}
                    placeholder={emailSettings.brevoApiKeyConfigured ? "•••••••••••• (configured)" : "xkeysib-..."}
                    className="w-full border bg-white rounded-lg px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    OR Resend API Key (100 free emails/day)
                  </label>
                  <input
                    type="password"
                    value={emailSettings.resendApiKey || ""}
                    onChange={(e) => setEmailSettings((p) => ({ ...p, resendApiKey: e.target.value }))}
                    placeholder={emailSettings.resendApiKeyConfigured ? "•••••••••••• (configured)" : "re_..."}
                    className="w-full border bg-white rounded-lg px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Gmail / SMTP Email</label>
                <input
                  type="email"
                  value={emailSettings.smtpUser}
                  onChange={(e) => setEmailSettings((p) => ({ ...p, smtpUser: e.target.value }))}
                  placeholder="yourgmail@gmail.com"
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Gmail App Password (16 chars)
                </label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    value={emailSettings.smtpPass}
                    onChange={(e) => setEmailSettings((p) => ({ ...p, smtpPass: e.target.value }))}
                    placeholder="xxxx xxxx xxxx xxxx"
                    className="w-full border rounded-lg pl-3 pr-10 py-2 text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-2.5 text-gray-500 hover:text-gray-800"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Sender Display Name</label>
                <input
                  type="text"
                  value={emailSettings.emailFromName}
                  onChange={(e) => setEmailSettings((p) => ({ ...p, emailFromName: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Reply-To Email</label>
                <input
                  type="email"
                  value={emailSettings.emailReplyTo}
                  onChange={(e) => setEmailSettings((p) => ({ ...p, emailReplyTo: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">SMTP Host</label>
                <input
                  type="text"
                  value={emailSettings.smtpHost}
                  onChange={(e) => setEmailSettings((p) => ({ ...p, smtpHost: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">SMTP Port (465 SSL / 587 TLS)</label>
                <input
                  type="number"
                  value={emailSettings.smtpPort}
                  onChange={(e) => setEmailSettings((p) => ({ ...p, smtpPort: Number(e.target.value) }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t text-sm">
              <label className="flex items-center gap-2 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={emailSettings.emailEnabled}
                  onChange={(e) => setEmailSettings((p) => ({ ...p, emailEnabled: e.target.checked }))}
                />
                Enable Automated Email Engine
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={emailSettings.autoEmailOnVerify}
                  onChange={(e) =>
                    setEmailSettings((p) => ({ ...p, autoEmailOnVerify: e.target.checked }))
                  }
                />
                Automatically email customer with PDF downloads when Admin verifies payment
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={emailSettings.autoEmailOnOrderPlaced}
                  onChange={(e) =>
                    setEmailSettings((p) => ({ ...p, autoEmailOnOrderPlaced: e.target.checked }))
                  }
                />
                Also send &quot;Order Received&quot; confirmation email immediately after checkout
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={emailSettings.autoEmailAdminOnOrder !== false}
                  onChange={(e) =>
                    setEmailSettings((p) => ({ ...p, autoEmailAdminOnOrder: e.target.checked }))
                  }
                />
                Send instant email alert to Admin whenever a new order is placed
              </label>
              <div className="pl-6 pt-1 max-w-md">
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Admin Notification Email(s) <span className="font-normal text-gray-400">(optional, comma-separated; defaults to SMTP email)</span>
                </label>
                <input
                  type="text"
                  placeholder={emailSettings.smtpUser || "contact.pdfmart@gmail.com"}
                  value={emailSettings.adminNotificationEmail || ""}
                  onChange={(e) =>
                    setEmailSettings((p) => ({ ...p, adminNotificationEmail: e.target.value }))
                  }
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : "Save SMTP & Email Settings"}
            </button>
          </form>

          {/* Send Test Email Card */}
          <form onSubmit={handleSendTest} className="bg-white rounded-xl border p-6 shadow-sm space-y-4 self-start">
            <h3 className="font-bold text-lg text-gray-900 border-b pb-2">Send Test Email</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Verify your Gmail App Password works and inspect the real branded HTML template inside your inbox.
            </p>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Template to Test</label>
              <select
                value={selectedTpl}
                onChange={(e) => setSelectedTpl(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
              >
                {TEMPLATE_META.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Recipient Email</label>
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="nstasin81@gmail.com"
                required
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={sendingTest}
              className="w-full py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {sendingTest ? "Sending Test..." : "Send Test Email"}
            </button>
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
              <strong>Render Free Tier Note:</strong> Outbound SMTP (465/587) gets blocked with <code>Connection timeout</code>. Configure your free 60-second Google Apps Script URL or Brevo API Key at the top-left so emails send reliably over HTTPS.
            </div>
          </form>
        </div>
      )}

      {/* ================= TAB 2: TEMPLATES & LIVE PREVIEW ================= */}
      {subTab === "templates" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {TEMPLATE_META.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setSelectedTpl(m.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition ${
                  selectedTpl === m.key
                    ? "bg-gray-900 text-white border-gray-900"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
              >
                {m.label}
                <span className="ml-2 px-1.5 py-0.5 rounded bg-white/20 text-[10px]">{m.badge}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Editor */}
            <div className="bg-white rounded-xl border p-5 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="font-bold text-base text-gray-900">Customize Template</h3>
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={saving}
                  className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Save Templates"}
                </button>
              </div>

              <div className="text-[11px] text-gray-500 bg-gray-50 border rounded-lg p-2.5">
                <strong>Variables:</strong>{" "}
                <code>{"{{customerName}}"}</code>, <code>{"{{orderId}}"}</code>,{" "}
                <code>{"{{totalPrice}}"}</code>, <code>{"{{storeName}}"}</code>,{" "}
                <code>{"{{productName}}"}</code>, <code>{"{{couponCode}}"}</code>,{" "}
                <code>{"{{portalUrl}}"}</code>, <code>{"{{productUrl}}"}</code>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Email Subject</label>
                <input
                  type="text"
                  value={activeTpl.subject || ""}
                  onChange={(e) => updateTplField("subject", e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Headline Line 1 (Coral)</label>
                  <input
                    type="text"
                    value={activeTpl.headlinePrimary || ""}
                    onChange={(e) => updateTplField("headlinePrimary", e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Headline Line 2 (Teal)</label>
                  <input
                    type="text"
                    value={activeTpl.headlineSecondary || ""}
                    onChange={(e) => updateTplField("headlineSecondary", e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Hero Banner Image URL (optional — 600px wide)
                </label>
                <input
                  type="text"
                  value={activeTpl.heroBannerUrl || ""}
                  onChange={(e) => updateTplField("heroBannerUrl", e.target.value)}
                  placeholder="https://... (leave empty for clean headline-only hero)"
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Body Copy</label>
                <textarea
                  rows={4}
                  value={activeTpl.bodyText || ""}
                  onChange={(e) => updateTplField("bodyText", e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Highlight Card Title</label>
                  <input
                    type="text"
                    value={activeTpl.highlightTitle || ""}
                    onChange={(e) => updateTplField("highlightTitle", e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Highlight Card Subtitle</label>
                  <input
                    type="text"
                    value={activeTpl.highlightSubtitle || ""}
                    onChange={(e) => updateTplField("highlightSubtitle", e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">CTA Button Label</label>
                  <input
                    type="text"
                    value={activeTpl.ctaText || ""}
                    onChange={(e) => updateTplField("ctaText", e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">CTA Link URL</label>
                  <input
                    type="text"
                    value={activeTpl.ctaUrl || ""}
                    onChange={(e) => updateTplField("ctaUrl", e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Footer Note</label>
                <input
                  type="text"
                  value={activeTpl.footerNote || ""}
                  onChange={(e) => updateTplField("footerNote", e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2 border-t">
                {[
                  ["outerBg", "Outer"],
                  ["headerBg", "Header"],
                  ["bodyBg", "Body"],
                  ["primaryColor", "Title 1"],
                  ["accentColor", "Button"],
                  ["highlightBg", "Box"],
                ].map(([field, label]) => (
                  <label key={field} className="text-[10px] font-bold text-gray-600 flex flex-col gap-1">
                    {label}
                    <input
                      type="color"
                      value={activeTpl[field] || "#000000"}
                      onChange={(e) => updateTplField(field, e.target.value)}
                      className="w-full h-8 rounded border cursor-pointer"
                    />
                  </label>
                ))}
              </div>

              <button
                type="button"
                onClick={() => refreshTemplatePreview(selectedTpl, activeTpl)}
                className="w-full py-2 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh Live Preview
              </button>
            </div>

            {/* Live Email Preview */}
            <div className="bg-white rounded-xl border p-4 shadow-sm flex flex-col">
              <div className="flex items-center justify-between border-b pb-2 mb-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-gray-500">Live Gmail Template Preview</p>
                  <p className="text-xs text-gray-900 font-semibold truncate">{previewSubject}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPreviewMode("desktop")}
                    className={`p-1.5 rounded ${
                      previewMode === "desktop" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"
                    }`}
                    title="Desktop preview"
                  >
                    <Monitor className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode("mobile")}
                    className={`p-1.5 rounded ${
                      previewMode === "mobile" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"
                    }`}
                    title="Mobile preview"
                  >
                    <Smartphone className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex-1 flex justify-center bg-gray-100 rounded-lg p-2 overflow-auto min-h-[540px]">
                {previewLoading ? (
                  <div className="self-center animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
                ) : (
                  <iframe
                    title="Email Template Preview"
                    srcDoc={previewHtml}
                    sandbox=""
                    className="bg-white rounded shadow-sm border"
                    style={{
                      width: previewMode === "mobile" ? "360px" : "100%",
                      height: "660px",
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 3: NEW PRODUCT / CAMPAIGN BLAST ================= */}
      {subTab === "campaign" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-lg text-gray-900 border-b pb-2">
              Send New Product or Promo Email Campaign
            </h3>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Campaign Template</label>
              <select
                value={campaignTpl}
                onChange={(e) => setCampaignTpl(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="newProduct">New Product Launch (Spotlight Card)</option>
                <option value="customPromo">Festival / Promo / Coupon Blast</option>
              </select>
            </div>

            {campaignTpl === "newProduct" && (
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Select New Product</label>
                <select
                  value={campaignProductId}
                  onChange={(e) => setCampaignProductId(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">-- Choose a product from catalog --</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.price} {p.discount ? `-${p.discount}%` : ""})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {campaignTpl === "customPromo" && (
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Coupon Code to Highlight</label>
                <input
                  type="text"
                  value={campaignCoupon}
                  onChange={(e) => setCampaignCoupon(e.target.value)}
                  placeholder="EVORISE10"
                  className="w-full border rounded-lg px-3 py-2 text-sm font-mono uppercase"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Target Audience</label>
              <select
                value={campaignAudience}
                onChange={(e) => setCampaignAudience(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="all">All Saved Customer Emails ({stats.totalContacts})</option>
                <option value="buyers">Only Past Buyers (Guest + Registered)</option>
                <option value="subscribers">Only Newsletter Subscribers</option>
                <option value="selected">Select Specific Customers ({selectedEmails.length} chosen)</option>
              </select>
            </div>

            {campaignAudience === "selected" && (
              <div className="max-h-56 overflow-y-auto border rounded-lg p-2 space-y-1 bg-gray-50">
                {contacts
                  .filter((c) => !c.unsubscribed)
                  .map((c) => (
                    <label
                      key={c.email}
                      className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-white text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedEmails.includes(c.email)}
                        onChange={(e) =>
                          setSelectedEmails((prev) =>
                            e.target.checked ? [...prev, c.email] : prev.filter((x) => x !== c.email)
                          )
                        }
                      />
                      <span className="font-semibold">{c.email}</span>
                      {c.name && <span className="text-gray-500">({c.name})</span>}
                    </label>
                  ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleSendCampaign}
              disabled={sendingCampaign}
              className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {sendingCampaign ? "Sending Campaign..." : "Send Email Campaign Now"}
            </button>
          </div>

          <div className="bg-white rounded-xl border p-4 shadow-sm">
            <p className="text-xs font-bold text-gray-500 mb-2">Campaign Email Preview</p>
            {campaignPreviewHtml ? (
              <iframe
                key={`${campaignTpl}-${campaignProductId}-${campaignPreviewHtml.length}`}
                title="Campaign Preview"
                srcDoc={campaignPreviewHtml}
                sandbox="allow-same-origin"
                className="w-full bg-gray-100 rounded-lg border block"
                style={{ height: "620px" }}
              />
            ) : (
              <div className="w-full h-[620px] flex items-center justify-center bg-gray-50 rounded-lg border text-xs text-gray-500">
                Loading campaign preview...
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 4: SAVED CUSTOMER EMAILS & SEND LOGS ================= */}
      {subTab === "contacts" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-bold text-lg text-gray-900">
                All Saved Customer Emails ({filteredContacts.length})
              </h3>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3.5 py-2 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <input
                type="text"
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                placeholder="Search by email, name, or phone..."
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <form onSubmit={handleAddContact} className="flex gap-2">
                <input
                  type="text"
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  placeholder="Name (optional)"
                  className="border rounded-lg px-3 py-2 text-sm w-36"
                />
                <input
                  type="email"
                  value={newContactEmail}
                  onChange={(e) => setNewContactEmail(e.target.value)}
                  placeholder="Add customer email..."
                  required
                  className="border rounded-lg px-3 py-2 text-sm flex-1"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </form>
            </div>

            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 border-b text-gray-600 font-bold">
                  <tr>
                    <th className="p-3">#</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Source</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredContacts.map((c, idx) => (
                    <tr key={c.email} className="hover:bg-gray-50">
                      <td className="p-3 font-semibold text-gray-500">{idx + 1}</td>
                      <td className="p-3 font-semibold text-gray-900">{c.email}</td>
                      <td className="p-3 text-gray-700">{c.name || "—"}</td>
                      <td className="p-3 text-gray-600">{c.phone || "—"}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {(c.sources || []).map((s) => (
                            <span
                              key={s}
                              className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 text-[10px] font-bold capitalize"
                            >
                              {s.replace("_", " ")}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-3">
                        {c.unsubscribed ? (
                          <span className="text-red-600 font-bold">Unsubscribed</span>
                        ) : (
                          <span className="text-green-700 font-bold">Active</span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteContact(c.email)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                          title="Remove from subscribers"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredContacts.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-gray-400">
                        No saved customer emails found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Email Send Logs */}
          <div className="bg-white rounded-xl border p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-lg text-gray-900">Recent Email Delivery Logs</h3>
            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 border-b text-gray-600 font-bold">
                  <tr>
                    <th className="p-3">Status</th>
                    <th className="p-3">Recipient</th>
                    <th className="p-3">Subject</th>
                    <th className="p-3">Template</th>
                    <th className="p-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {logs.map((log) => (
                    <tr key={log._id} className="hover:bg-gray-50">
                      <td className="p-3">
                        {log.status === "sent" ? (
                          <span className="inline-flex items-center gap-1 text-green-700 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Sent
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 text-red-600 font-bold"
                            title={log.error}
                          >
                            <XCircle className="w-3.5 h-3.5" /> Failed
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-semibold">{log.recipient}</td>
                      <td className="p-3 max-w-xs truncate" title={log.subject}>
                        {log.subject}
                        {log.error && <div className="text-[10px] text-red-500">{log.error}</div>}
                      </td>
                      <td className="p-3 text-gray-600">{log.templateKey}</td>
                      <td className="p-3 text-gray-500">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {logs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-gray-400">
                        No emails sent yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
