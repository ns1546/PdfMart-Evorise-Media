import { useState } from "react";
import { uploadFileToStorage } from "../services/storageService";
import { toast } from "react-toastify";
import { Upload, Plus, Trash2, Save } from "lucide-react";

function ImageUploadInput({ label, value, onChange, folder = "branding" }) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url, provider } = await uploadFileToStorage(file, folder);
      onChange(url);
      toast.success(`Uploaded to ${provider === "firebase" ? "Firebase Storage" : "server"}`);
    } catch {
      toast.error("Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="block text-xs font-semibold text-gray-700 mb-1">{label}</label>
      <div className="flex gap-2 items-center">
        <input
          type="text"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://..."
          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
        />
        <label className="px-3 py-2 bg-gray-900 text-white rounded-lg text-xs font-semibold cursor-pointer hover:bg-black flex items-center gap-1.5 whitespace-nowrap">
          <Upload className="w-3.5 h-3.5" />
          {uploading ? "Uploading..." : "Upload"}
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} disabled={uploading} />
        </label>
      </div>
      {value && (
        <img src={value} alt={label} className="mt-2 h-12 w-auto rounded border object-contain bg-gray-50 p-1" />
      )}
    </div>
  );
}

function TextField({ label, value, onChange, multiline = false, rows = 3 }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-700 mb-1">{label}</label>
      {multiline ? (
        <textarea
          rows={rows}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
        />
      ) : (
        <input
          type="text"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
        />
      )}
    </div>
  );
}

export default function AdminCmsPanel({ settings, setSettings, onSave }) {
  const updateField = (key, val) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const stats = settings.aboutStats || [];
  const team = settings.aboutTeam || [];
  const navLinks = settings.navLinks || [];
  const footerQuickLinks = settings.footerQuickLinks || [];
  const serviceFeatures = settings.serviceFeatures || [];
  const homeCustomSections = settings.homeCustomSections || [];
  const announcements = settings.announcements || [];

  const updateArrayItem = (field, idx, key, val) => {
    const next = [...(settings[field] || [])];
    next[idx] = { ...next[idx], [key]: val };
    updateField(field, next);
  };

  const updateStat = (idx, key, val) => {
    const next = [...stats];
    next[idx] = { ...next[idx], [key]: val };
    updateField("aboutStats", next);
  };

  const updateTeam = (idx, key, val) => {
    const next = [...team];
    next[idx] = { ...next[idx], [key]: val };
    updateField("aboutTeam", next);
  };

  return (
    <form onSubmit={onSave} className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Full Website Content & Text (CMS)</h2>
          <p className="text-sm text-gray-500">
            Edit every text, heading, button, image, payment option, and legal page across your entire store.
          </p>
        </div>
        <button
          type="submit"
          className="px-6 py-2.5 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition flex items-center gap-2 self-start sm:self-auto"
        >
          <Save className="w-4 h-4" />
          Save All Content
        </button>
      </div>

      {/* Perfect Image Size Guide for Admin */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-900 space-y-1.5">
        <p className="font-bold text-sm">📐 Recommended Image Sizes for Perfect Mobile &amp; Desktop View</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1">
          <span>• <strong>Hero Banner:</strong> 1200 × 480 px (2.5:1)</span>
          <span>• <strong>Middle Promo Banner:</strong> 1200 × 380 px (3.1:1)</span>
          <span>• <strong>New PDF Release Banner:</strong> 600 × 750 px / 800 × 400 px</span>
          <span>• <strong>Product / PDF Cover:</strong> 800 × 800 px (1:1 Square)</span>
          <span>• <strong>Store Logo:</strong> 320 × 90 px (Transparent PNG)</span>
          <span>• <strong>Favicon:</strong> 64 × 64 px (PNG)</span>
          <span>• <strong>About Hero Image:</strong> 1000 × 650 px (3:2)</span>
          <span>• <strong>Custom Home Section:</strong> 800 × 600 px (4:3)</span>
          <span>• <strong>Team Member Avatar:</strong> 400 × 400 px (1:1 Square)</span>
        </div>
      </div>

      {/* 1. Branding & Logos */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h3 className="font-bold text-lg text-gray-900 border-b pb-2">1. Branding, Domain, Concerns &amp; Footer Copyright</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="Store Name" value={settings.storeName} onChange={(v) => updateField("storeName", v)} />
          <TextField label="Domain Name" value={settings.storeDomain} onChange={(v) => updateField("storeDomain", v)} />
          <TextField label="Concern / Mother Company Statement" value={settings.concernBadgeText} onChange={(v) => updateField("concernBadgeText", v)} />
          <TextField label="Store Tagline (Browser Title)" value={settings.storeTagline} onChange={(v) => updateField("storeTagline", v)} />
          <ImageUploadInput label="Store Logo (320×90 px PNG)" value={settings.storeLogoUrl} onChange={(v) => updateField("storeLogoUrl", v)} folder="branding" />
          <ImageUploadInput label="Favicon (64×64 px PNG)" value={settings.storeFaviconUrl} onChange={(v) => updateField("storeFaviconUrl", v)} folder="branding" />
          <TextField label="Mother Company / Developer Name" value={settings.developerName} onChange={(v) => updateField("developerName", v)} />
          <TextField label="Copyright Text" value={settings.copyrightText} onChange={(v) => updateField("copyrightText", v)} />
          <TextField label="WhatsApp Support URL" value={settings.storeWhatsapp} onChange={(v) => updateField("storeWhatsapp", v)} />
          <TextField label="YouTube Channel URL" value={settings.socialYoutube} onChange={(v) => updateField("socialYoutube", v)} />
        </div>
        <div className="pt-3 border-t space-y-3">
          <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enableReviews !== false}
              onChange={(e) => updateField("enableReviews", e.target.checked)}
              className="w-4 h-4 accent-red-600"
            />
            Enable Authentic Customer Reviews (Text &amp; Star Rating Only — No Image Sharing)
          </label>
          <p className="text-xs text-gray-500">
            Uncheck anytime to hide &amp; deactivate product reviews across the store.
          </p>
        </div>

        {/* Guest Checkout Toggle + Clear Behavior Explanation */}
        <div className="pt-3 border-t space-y-2">
          <label className="inline-flex items-center gap-2 text-sm font-bold text-gray-900 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enableGuestCheckout !== false}
              onChange={(e) => updateField("enableGuestCheckout", e.target.checked)}
              className="w-4 h-4 accent-red-600"
            />
            Enable Account-less (Guest) Orders &amp; Instant Guest Access
          </label>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
            <p>
              <strong>When Enabled:</strong> Visitors can click <em>Buy Now</em> or <em>Checkout</em> without creating an account, recover PDFs/orders via Phone, Email, TrxID, or Order ID, and automatically link guest orders if they sign up later.
            </p>
            <p>
              <strong>When Disabled:</strong> Customers must sign in or register before accessing Checkout or placing an order.
            </p>
          </div>

          {/* Manual WhatsApp Product Delivery Option */}
          <div className="pt-2 grid grid-cols-1 md:grid-cols-2 gap-3 items-center bg-green-50/70 border border-green-200 rounded-lg p-3">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-green-900 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.enableWhatsappDelivery !== false}
                onChange={(e) => updateField("enableWhatsappDelivery", e.target.checked)}
                className="w-4 h-4 accent-green-600"
              />
              Enable Manual WhatsApp Product Delivery Button (Portal + Admin Orders)
            </label>
            <TextField
              label="Customer Portal WhatsApp Button Label"
              value={settings.whatsappDeliveryLabel || "Get PDF via WhatsApp"}
              onChange={(v) => updateField("whatsappDeliveryLabel", v)}
              placeholder="Get PDF via WhatsApp"
            />
          </div>
        </div>

        {/* Language & Store Mode Controls */}
        <div className="pt-3 border-t grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Default Storefront Language (English / বাংলা)
            </label>
            <select
              value={settings.defaultLanguage || "en"}
              onChange={(e) => updateField("defaultLanguage", e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
            >
              <option value="en">English (Default)</option>
              <option value="bn">বাংলা (Bangla Default)</option>
            </select>
            <p className="text-[11px] text-gray-500 mt-1">
              Visitors can still switch EN / বাংলা anytime using the header toggle.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Store Type / Mode (Switch PDF Store ↔ General Store)
            </label>
            <select
              value={settings.storeMode || "digital"}
              onChange={(e) => updateField("storeMode", e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
            >
              <option value="digital">Digital PDF / eBook Store</option>
              <option value="physical">General Physical E-Commerce Store</option>
              <option value="hybrid">Hybrid (Both Digital PDFs &amp; Physical Products)</option>
            </select>
            <div className="flex flex-wrap gap-2 mt-2">
              <button
                type="button"
                onClick={() =>
                  setSettings((prev) => ({
                    ...prev,
                    storeMode: "physical",
                    enableCOD: true,
                    navShopText: "Shop All",
                    navOrdersText: "My Orders",
                    searchPlaceholder: "Search products...",
                    categoriesLabel: "Categories",
                    categoriesTitle: "Browse Categories",
                    flashSalesTitle: "Flash Sales",
                    bestSellingTitle: "Best Selling Products",
                    exploreTitle: "Explore Our Products",
                    newArrivalTitle: "New Arrivals",
                  }))
                }
                className="px-2.5 py-1 rounded bg-gray-900 text-white text-[11px] font-semibold hover:bg-black"
              >
                Switch Labels to General Store
              </button>
              <button
                type="button"
                onClick={() =>
                  setSettings((prev) => ({
                    ...prev,
                    storeMode: "digital",
                    enableCOD: false,
                    navShopText: "All PDFs",
                    navOrdersText: "📥 My Downloads",
                    searchPlaceholder: "Search PDF books, guides, templates...",
                    categoriesLabel: "PDF Categories",
                    categoriesTitle: "Browse PDF Library",
                    flashSalesTitle: "Flash PDF Offers",
                    bestSellingTitle: "Best Selling PDFs",
                    exploreTitle: "Explore Our PDF Collection",
                    newArrivalTitle: "New PDF Releases",
                  }))
                }
                className="px-2.5 py-1 rounded bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700"
              >
                Switch Labels to PDF Store
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Announcement Bar & Dynamic Navigation Links */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2">
          <h3 className="font-bold text-lg text-gray-900">
            2. Top Announcement Header (Create / Edit / Delete) &amp; Navigation
          </h3>
          <button
            type="button"
            onClick={() =>
              updateField("announcements", [
                ...announcements,
                { text: "🔥 New Offer!", ctaText: "Browse PDFs", link: "/explore", isActive: true },
              ])
            }
            className="text-xs px-3 py-1.5 bg-red-600 text-white hover:bg-red-700 rounded-lg font-semibold flex items-center gap-1 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" /> Create Announcement
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700">
          <input
            type="checkbox"
            checked={!!settings.isAnnouncementActive}
            onChange={(e) => updateField("isAnnouncementActive", e.target.checked)}
            className="rounded border-gray-300 text-red-600"
          />
          Enable Top Announcement Bar
        </label>

        {announcements.length === 0 ? (
          <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-lg border">
            No announcements active (top bar is hidden). Click &quot;Create Announcement&quot; above to add one.
          </p>
        ) : (
          <div className="space-y-2">
            {announcements.map((ann, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-gray-50 p-2.5 rounded-lg border"
              >
                <input
                  type="text"
                  value={ann.text}
                  onChange={(e) => updateArrayItem("announcements", idx, "text", e.target.value)}
                  placeholder="Announcement text..."
                  className="md:col-span-5 px-2.5 py-1.5 border rounded text-sm bg-white"
                />
                <input
                  type="text"
                  value={ann.ctaText}
                  onChange={(e) => updateArrayItem("announcements", idx, "ctaText", e.target.value)}
                  placeholder="Button text"
                  className="md:col-span-2 px-2.5 py-1.5 border rounded text-sm bg-white"
                />
                <input
                  type="text"
                  value={ann.link}
                  onChange={(e) => updateArrayItem("announcements", idx, "link", e.target.value)}
                  placeholder="/explore"
                  className="md:col-span-2 px-2.5 py-1.5 border rounded text-sm font-mono bg-white"
                />
                <label className="md:col-span-2 flex items-center gap-1.5 text-xs font-semibold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ann.isActive !== false}
                    onChange={(e) => updateArrayItem("announcements", idx, "isActive", e.target.checked)}
                  />
                  Active
                </label>
                <button
                  type="button"
                  onClick={() => updateField("announcements", announcements.filter((_, i) => i !== idx))}
                  className="md:col-span-1 text-red-500 hover:text-red-700 text-xs font-semibold flex items-center gap-1 justify-end"
                  title="Delete announcement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2 border-t">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-gray-800">Navbar Menu Links</span>
            <button
              type="button"
              onClick={() => updateField("navLinks", [...navLinks, { label: "New Link", path: "/explore", highlight: "none" }])}
              className="text-xs px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Nav Link
            </button>
          </div>
          <div className="space-y-2">
            {navLinks.map((nl, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center bg-gray-50 p-2.5 rounded-lg border">
                <input
                  type="text"
                  value={nl.label}
                  onChange={(e) => updateArrayItem("navLinks", idx, "label", e.target.value)}
                  placeholder="Label"
                  className="px-2.5 py-1.5 border rounded text-sm bg-white"
                />
                <input
                  type="text"
                  value={nl.path}
                  onChange={(e) => updateArrayItem("navLinks", idx, "path", e.target.value)}
                  placeholder="/explore"
                  className="px-2.5 py-1.5 border rounded text-sm font-mono bg-white"
                />
                <select
                  value={nl.highlight || "none"}
                  onChange={(e) => updateArrayItem("navLinks", idx, "highlight", e.target.value)}
                  className="px-2.5 py-1.5 border rounded text-sm bg-white"
                >
                  <option value="none">Normal Style</option>
                  <option value="orange">Orange Highlight</option>
                  <option value="amber">Amber Highlight</option>
                </select>
                <button
                  type="button"
                  onClick={() => updateField("navLinks", navLinks.filter((_, i) => i !== idx))}
                  className="text-red-500 hover:text-red-700 text-xs font-semibold flex items-center gap-1 justify-end"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
            <TextField label="My Orders / Downloads Link Label" value={settings.navOrdersText} onChange={(v) => updateField("navOrdersText", v)} />
            <TextField label="Search Placeholder" value={settings.searchPlaceholder} onChange={(v) => updateField("searchPlaceholder", v)} />
          </div>
        </div>
      </div>

      {/* 3. Home Page Sections & Service Guarantees */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h3 className="font-bold text-lg text-gray-900 border-b pb-2">3. Home Page Sections & Service Guarantees</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <TextField label="Flash Sales Label" value={settings.flashSalesLabel} onChange={(v) => updateField("flashSalesLabel", v)} />
          <TextField label="Flash Sales Title" value={settings.flashSalesTitle} onChange={(v) => updateField("flashSalesTitle", v)} />
          <TextField label="Flash Sales Button" value={settings.flashSalesCtaText} onChange={(v) => updateField("flashSalesCtaText", v)} />
          <TextField label="Categories Label" value={settings.categoriesLabel} onChange={(v) => updateField("categoriesLabel", v)} />
          <TextField label="Categories Title" value={settings.categoriesTitle} onChange={(v) => updateField("categoriesTitle", v)} />
          <TextField label="Best Selling Label" value={settings.bestSellingLabel} onChange={(v) => updateField("bestSellingLabel", v)} />
          <TextField label="Best Selling Title" value={settings.bestSellingTitle} onChange={(v) => updateField("bestSellingTitle", v)} />
          <TextField label="Explore Label" value={settings.exploreLabel} onChange={(v) => updateField("exploreLabel", v)} />
          <TextField label="Explore Title" value={settings.exploreTitle} onChange={(v) => updateField("exploreTitle", v)} />
          <TextField label="New Arrival Label" value={settings.newArrivalLabel} onChange={(v) => updateField("newArrivalLabel", v)} />
          <TextField label="New Arrival Title" value={settings.newArrivalTitle} onChange={(v) => updateField("newArrivalTitle", v)} />
          <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 bg-gray-50 border rounded-lg p-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showNewArrivalSection !== false}
                onChange={(e) => updateField("showNewArrivalSection", e.target.checked)}
                className="w-4 h-4 accent-red-600"
              />
              Show "New PDF Releases" Banner Section on Home Page
            </label>
            <span className="text-[11px] text-gray-500">
              Create, edit, or delete New PDF Release banners in Admin → <strong>Banners</strong> (Placement: <strong>New PDF Release Banner</strong>).
            </span>
          </div>
        </div>

        {/* Flash Sale Countdown Control (Create / Edit Timing / Delete) */}
        <div className="pt-3 border-t">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <span className="text-sm font-bold text-gray-800">Flash Sale Countdown Timer</span>
              <p className="text-xs text-gray-500">
                Create, set end date/time or quick duration, or delete the Flash Sale countdown shown on the Home page.
              </p>
            </div>
            {settings.flashSaleCountdownEnabled === false ? (
              <button
                type="button"
                onClick={() => {
                  const defaultEnd = new Date(Date.now() + 3 * 3600 * 1000).toISOString();
                  setSettings((prev) => ({
                    ...prev,
                    flashSaleCountdownEnabled: true,
                    flashSaleEndTime: defaultEnd,
                    flashSaleCountdownLabel: prev.flashSaleCountdownLabel || "Ends in",
                  }));
                }}
                className="text-xs px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Create Flash Countdown
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setSettings((prev) => ({
                    ...prev,
                    flashSaleCountdownEnabled: false,
                    flashSaleEndTime: "",
                  }))
                }
                className="text-xs px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Countdown
              </button>
            )}
          </div>

          {settings.flashSaleCountdownEnabled !== false && (
            <div className="p-4 rounded-xl border bg-gray-50 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <TextField
                  label="Countdown Label"
                  value={settings.flashSaleCountdownLabel || "Ends in"}
                  onChange={(v) => updateField("flashSaleCountdownLabel", v)}
                  placeholder="Ends in"
                />
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    End Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={
                      settings.flashSaleEndTime
                        ? new Date(
                            new Date(settings.flashSaleEndTime).getTime() -
                              new Date().getTimezoneOffset() * 60000
                          )
                            .toISOString()
                            .slice(0, 16)
                        : ""
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      updateField(
                        "flashSaleEndTime",
                        val ? new Date(val).toISOString() : ""
                      );
                    }}
                    className="w-full border rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-red-500 outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-gray-600">Quick Set Timing:</span>
                {[
                  { label: "+1 Hour", hours: 1 },
                  { label: "+3 Hours", hours: 3 },
                  { label: "+12 Hours", hours: 12 },
                  { label: "+24 Hours", hours: 24 },
                  { label: "+3 Days", hours: 72 },
                  { label: "+7 Days", hours: 168 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      updateField(
                        "flashSaleEndTime",
                        new Date(Date.now() + preset.hours * 3600 * 1000).toISOString()
                      )
                    }
                    className="px-2.5 py-1 rounded-md bg-white border border-gray-300 hover:border-red-500 hover:text-red-600 text-xs font-semibold transition"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="pt-3 border-t">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-gray-800">Service Feature Cards (Add / Edit / Delete)</span>
            <button
              type="button"
              onClick={() =>
                updateField("serviceFeatures", [
                  ...serviceFeatures,
                  { title: "NEW FEATURE", desc: "Feature description", icon: "zap" },
                ])
              }
              className="text-xs px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Feature Card
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {serviceFeatures.map((sf, idx) => (
              <div key={idx} className="p-3 border rounded-lg space-y-2 bg-gray-50">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-500">Feature #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => updateField("serviceFeatures", serviceFeatures.filter((_, i) => i !== idx))}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <TextField label="Title" value={sf.title} onChange={(v) => updateArrayItem("serviceFeatures", idx, "title", v)} />
                <TextField label="Description" value={sf.desc} onChange={(v) => updateArrayItem("serviceFeatures", idx, "desc", v)} />
                <select
                  value={sf.icon || "zap"}
                  onChange={(e) => updateArrayItem("serviceFeatures", idx, "icon", e.target.value)}
                  className="w-full px-2.5 py-1.5 border rounded text-xs bg-white"
                >
                  <option value="zap">Instant / Bolt Icon</option>
                  <option value="headset">Support Headset Icon</option>
                  <option value="shield">Verified Check Icon</option>
                  <option value="file">PDF File Icon</option>
                  <option value="truck">Delivery Icon</option>
                </select>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-gray-800">Custom Home Page Showcase Sections (Add / Edit / Delete)</span>
            <button
              type="button"
              onClick={() =>
                updateField("homeCustomSections", [
                  ...homeCustomSections,
                  {
                    badge: "New Section",
                    title: "Section Title",
                    subtitle: "",
                    body: "Write your section details here...",
                    ctaText: "Explore",
                    ctaLink: "/explore",
                    imageUrl: "",
                  },
                ])
              }
              className="text-xs px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Home Section
            </button>
          </div>
          <div className="space-y-4">
            {homeCustomSections.map((sec, idx) => (
              <div key={idx} className="p-4 border rounded-xl bg-gray-50 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-600">Home Section #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => updateField("homeCustomSections", homeCustomSections.filter((_, i) => i !== idx))}
                    className="text-red-500 hover:text-red-700 text-xs font-semibold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove Section
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TextField label="Badge" value={sec.badge} onChange={(v) => updateArrayItem("homeCustomSections", idx, "badge", v)} />
                  <TextField label="Title" value={sec.title} onChange={(v) => updateArrayItem("homeCustomSections", idx, "title", v)} />
                  <TextField label="Subtitle" value={sec.subtitle} onChange={(v) => updateArrayItem("homeCustomSections", idx, "subtitle", v)} />
                  <ImageUploadInput label="Image (Optional)" value={sec.imageUrl} onChange={(v) => updateArrayItem("homeCustomSections", idx, "imageUrl", v)} folder="sections" />
                  <TextField label="Button Text" value={sec.ctaText} onChange={(v) => updateArrayItem("homeCustomSections", idx, "ctaText", v)} />
                  <TextField label="Button Link" value={sec.ctaLink} onChange={(v) => updateArrayItem("homeCustomSections", idx, "ctaLink", v)} />
                </div>
                <TextField label="Body Text" value={sec.body} onChange={(v) => updateArrayItem("homeCustomSections", idx, "body", v)} multiline rows={2} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. About Page */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h3 className="font-bold text-lg text-gray-900 border-b pb-2">4. About Page (Story, Stats & Team)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="About Title" value={settings.aboutPageTitle} onChange={(v) => updateField("aboutPageTitle", v)} />
          <ImageUploadInput label="About Story Image" value={settings.aboutImageUrl} onChange={(v) => updateField("aboutImageUrl", v)} folder="about" />
          <TextField label="Paragraph 1" value={settings.aboutParagraph1} onChange={(v) => updateField("aboutParagraph1", v)} multiline />
          <TextField label="Paragraph 2" value={settings.aboutParagraph2} onChange={(v) => updateField("aboutParagraph2", v)} multiline />
        </div>
        <TextField label="Highlight Banner Box" value={settings.aboutHighlightBox} onChange={(v) => updateField("aboutHighlightBox", v)} />

        <div className="pt-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-gray-800">Stats Cards</span>
            <button
              type="button"
              onClick={() => updateField("aboutStats", [...stats, { label: "10k", desc: "New Metric" }])}
              className="text-xs px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Stat
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {stats.map((st, idx) => (
              <div key={idx} className="p-3 border rounded-lg space-y-2 bg-gray-50">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-500">Stat #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => updateField("aboutStats", stats.filter((_, i) => i !== idx))}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <TextField label="Value" value={st.label} onChange={(v) => updateStat(idx, "label", v)} />
                <TextField label="Label" value={st.desc} onChange={(v) => updateStat(idx, "desc", v)} />
              </div>
            ))}
          </div>
        </div>

        <div className="pt-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-gray-800">Team Members</span>
            <button
              type="button"
              onClick={() => updateField("aboutTeam", [...team, { name: "New Member", role: "Team Role", img: "" }])}
              className="text-xs px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Member
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {team.map((m, idx) => (
              <div key={idx} className="p-3 border rounded-lg space-y-2 bg-gray-50">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-500">Member #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => updateField("aboutTeam", team.filter((_, i) => i !== idx))}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <TextField label="Name" value={m.name} onChange={(v) => updateTeam(idx, "name", v)} />
                <TextField label="Role" value={m.role} onChange={(v) => updateTeam(idx, "role", v)} />
                <ImageUploadInput label="Photo" value={m.img} onChange={(v) => updateTeam(idx, "img", v)} folder="team" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Contact, Auth & Footer */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h3 className="font-bold text-lg text-gray-900 border-b pb-2">5. Contact, Auth Pages & Footer Labels</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <TextField label="Contact Call Title" value={settings.contactCallTitle} onChange={(v) => updateField("contactCallTitle", v)} />
          <TextField label="Contact Call Subtitle" value={settings.contactCallSubtitle} onChange={(v) => updateField("contactCallSubtitle", v)} />
          <TextField label="Contact Form Button" value={settings.contactFormButtonText} onChange={(v) => updateField("contactFormButtonText", v)} />
          <TextField label="Contact Write Title" value={settings.contactWriteTitle} onChange={(v) => updateField("contactWriteTitle", v)} />
          <TextField label="Contact Write Subtitle" value={settings.contactWriteSubtitle} onChange={(v) => updateField("contactWriteSubtitle", v)} />
          <TextField label="Login Title" value={settings.authLoginTitle} onChange={(v) => updateField("authLoginTitle", v)} />
          <TextField label="Login Subtitle" value={settings.authLoginSubtitle} onChange={(v) => updateField("authLoginSubtitle", v)} />
          <TextField label="Signup Title" value={settings.authSignupTitle} onChange={(v) => updateField("authSignupTitle", v)} />
          <TextField label="Signup Subtitle" value={settings.authSignupSubtitle} onChange={(v) => updateField("authSignupSubtitle", v)} />
          <TextField label="Forgot Password Title" value={settings.authForgotTitle} onChange={(v) => updateField("authForgotTitle", v)} />
          <TextField label="Forgot Password Subtitle" value={settings.authForgotSubtitle} onChange={(v) => updateField("authForgotSubtitle", v)} />
          <TextField label="Footer Subscribe Title" value={settings.footerSubscribeTitle} onChange={(v) => updateField("footerSubscribeTitle", v)} />
          <TextField label="Footer Subscribe Text" value={settings.footerSubscribeText} onChange={(v) => updateField("footerSubscribeText", v)} />
          <TextField label="Footer App Title" value={settings.footerAppTitle} onChange={(v) => updateField("footerAppTitle", v)} />
          <TextField label="Footer App Subtitle" value={settings.footerAppSubtitle} onChange={(v) => updateField("footerAppSubtitle", v)} />
        </div>

        <div className="pt-3 border-t">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-gray-800">Footer Quick Links (Add / Edit / Delete)</span>
            <button
              type="button"
              onClick={() =>
                updateField("footerQuickLinks", [...footerQuickLinks, { label: "New Link", path: "/" }])
              }
              className="text-xs px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Footer Link
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {footerQuickLinks.map((fl, idx) => (
              <div key={idx} className="flex gap-2 items-center bg-gray-50 p-2 rounded-lg border">
                <input
                  type="text"
                  value={fl.label}
                  onChange={(e) => updateArrayItem("footerQuickLinks", idx, "label", e.target.value)}
                  placeholder="Label"
                  className="flex-1 px-2 py-1 border rounded text-sm bg-white"
                />
                <input
                  type="text"
                  value={fl.path}
                  onChange={(e) => updateArrayItem("footerQuickLinks", idx, "path", e.target.value)}
                  placeholder="/path"
                  className="w-32 px-2 py-1 border rounded text-sm font-mono bg-white"
                />
                <button
                  type="button"
                  onClick={() => updateField("footerQuickLinks", footerQuickLinks.filter((_, i) => i !== idx))}
                  className="text-red-500 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6. Payment Methods & Legal Pages */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h3 className="font-bold text-lg text-gray-900 border-b pb-2">6. Payment Options & Legal / FAQ Pages</h3>
        <div className="flex flex-wrap gap-6">
          {[
            ["enableCOD", "Cash on Delivery"],
            ["enableBkash", "bKash"],
            ["enableNagad", "Nagad"],
            ["enableCard", "Credit/Debit Card"],
          ].map(([key, label]) => (
            <label key={key} className="inline-flex items-center gap-2 text-sm font-medium text-gray-700">
              <input
                type="checkbox"
                checked={!!settings[key]}
                onChange={(e) => updateField(key, e.target.checked)}
                className="rounded border-gray-300 text-red-600"
              />
              {label}
            </label>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <TextField label="bKash Merchant/Personal Number" value={settings.bkashNumber} onChange={(v) => updateField("bkashNumber", v)} />
          <TextField label="Nagad Number" value={settings.nagadNumber} onChange={(v) => updateField("nagadNumber", v)} />
          <TextField label="Checkout Note" value={settings.checkoutNote} onChange={(v) => updateField("checkoutNote", v)} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <TextField label="Privacy Policy Content" value={settings.privacyPolicyContent} onChange={(v) => updateField("privacyPolicyContent", v)} multiline rows={5} />
          <TextField label="Terms Of Use Content" value={settings.termsOfUseContent} onChange={(v) => updateField("termsOfUseContent", v)} multiline rows={5} />
          <TextField label="FAQ Content" value={settings.faqContent} onChange={(v) => updateField("faqContent", v)} multiline rows={5} />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="px-8 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition flex items-center gap-2 shadow-lg shadow-red-600/20"
        >
          <Save className="w-5 h-5" />
          Publish All Changes Live
        </button>
      </div>
    </form>
  );
}
