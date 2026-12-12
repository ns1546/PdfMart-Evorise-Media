import { CreditCard, ShieldCheck, Save, AlertCircle } from "lucide-react";

export default function AdminPaymentPanel({ settings, setSettings, onSave }) {
  const updateField = (key, val) => setSettings((prev) => ({ ...prev, [key]: val }));
  const mode = settings.paymentMode || "manual";
  const provider = settings.automatedGatewayProvider || "sslcommerz";

  return (
    <form onSubmit={onSave} className="space-y-6">
      <div className="bg-white rounded-xl border p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-red-500" />
            Payment Gateways &amp; Transaction Verification
          </h2>
          <p className="text-sm text-gray-500">
            Switch between Manual bKash/Nagad Verification and Automated Online Payment Gateways anytime.
          </p>
        </div>
        <button
          type="submit"
          className="px-6 py-2.5 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 flex items-center gap-2 self-start sm:self-auto"
        >
          <Save className="w-4 h-4" /> Save Payment Settings
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="bg-white rounded-xl border p-6 shadow-sm space-y-4">
        <h3 className="font-bold text-lg text-gray-900 border-b pb-2">1. Active Checkout Payment Mode</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              id: "manual",
              title: "Manual Payment Only",
              desc: "Customers send money to your bKash/Nagad number and submit their sender number (+ optional TrxID) for admin verification.",
            },
            {
              id: "automated",
              title: "Automated Gateway Only",
              desc: "Manual bKash/Nagad details are deactivated on checkout. Customers pay online via your configured automated gateway.",
            },
            {
              id: "both",
              title: "Both Manual & Automated",
              desc: "Let customers choose between Manual bKash/Nagad verification or Automated Online Payment.",
            },
          ].map((opt) => (
            <label
              key={opt.id}
              className={`p-4 rounded-xl border-2 cursor-pointer transition ${
                mode === opt.id ? "border-red-500 bg-red-50/40" : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-gray-900 mb-1">
                <input
                  type="radio"
                  name="paymentMode"
                  checked={mode === opt.id}
                  onChange={() => updateField("paymentMode", opt.id)}
                />
                {opt.title}
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">{opt.desc}</p>
            </label>
          ))}
        </div>
      </div>

      {/* Manual Payment Settings */}
      <div
        className={`bg-white rounded-xl border p-6 shadow-sm space-y-4 ${
          mode === "automated" ? "opacity-50" : ""
        }`}
      >
        <div className="flex items-center justify-between border-b pb-2">
          <h3 className="font-bold text-lg text-gray-900">2. Manual Payment &amp; Verification Settings</h3>
          {mode === "automated" && (
            <span className="text-xs font-bold px-2.5 py-1 rounded bg-gray-200 text-gray-700">
              Deactivated (Automated Mode Active)
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-6 text-sm font-medium">
          {[
            ["enableBkash", "Enable bKash"],
            ["enableNagad", "Enable Nagad"],
            ["enableCOD", "Enable Cash on Delivery"],
            ["enableCard", "Enable Manual Card"],
            ["requireTrxId", "Require TrxID (instead of optional)"],
            ["instantPdfOnNumberSubmit", "Instant PDF Unlock on Payment Number Submit (Without Waiting for Admin Verification)"],
          ].map(([key, label]) => (
            <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={!!settings[key]}
                onChange={(e) => updateField(key, e.target.checked)}
                className="rounded text-red-600"
              />
              {label}
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Your bKash Number</label>
            <input
              type="text"
              value={settings.bkashNumber || ""}
              onChange={(e) => updateField("bkashNumber", e.target.value)}
              placeholder="01841411474"
              className="w-full border rounded-lg px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Your Nagad Number</label>
            <input
              type="text"
              value={settings.nagadNumber || ""}
              onChange={(e) => updateField("nagadNumber", e.target.value)}
              placeholder="01841411474"
              className="w-full border rounded-lg px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Checkout Note</label>
            <input
              type="text"
              value={settings.checkoutNote || ""}
              onChange={(e) => updateField("checkoutNote", e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Automated Payment Gateway Settings */}
      <div className="bg-white rounded-xl border p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            3. Automated Payment Gateway Credentials
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={!!settings.automatedGatewaySandbox}
              onChange={(e) => updateField("automatedGatewaySandbox", e.target.checked)}
            />
            Sandbox / Test Mode
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Gateway Provider</label>
            <select
              value={provider}
              onChange={(e) => updateField("automatedGatewayProvider", e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm bg-white font-semibold"
            >
              <option value="sslcommerz">SSLCommerz (Bangladesh: bKash, Nagad, Cards)</option>
              <option value="bkash_api">bKash Tokenized Checkout API</option>
              <option value="aamarpay">aamarPay</option>
              <option value="stripe">Stripe (International Cards)</option>
              <option value="custom">Custom Payment Gateway URL</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Checkout Button Label</label>
            <input
              type="text"
              value={settings.automatedGatewayLabel || ""}
              onChange={(e) => updateField("automatedGatewayLabel", e.target.value)}
              placeholder="Pay Online (bKash / Nagad / Card)"
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>

        {provider === "sslcommerz" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-blue-50/50 rounded-xl border border-blue-100">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">SSLCommerz Store ID</label>
              <input
                type="text"
                value={settings.sslcommerzStoreId || ""}
                onChange={(e) => updateField("sslcommerzStoreId", e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">SSLCommerz Store Password</label>
              <input
                type="password"
                value={settings.sslcommerzStorePassword || ""}
                onChange={(e) => updateField("sslcommerzStorePassword", e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono bg-white"
              />
            </div>
          </div>
        )}

        {provider === "bkash_api" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-pink-50/50 rounded-xl border border-pink-100">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">bKash App Key</label>
              <input
                type="text"
                value={settings.bkashAppKey || ""}
                onChange={(e) => updateField("bkashAppKey", e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">bKash App Secret</label>
              <input
                type="password"
                value={settings.bkashAppSecret || ""}
                onChange={(e) => updateField("bkashAppSecret", e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">bKash Merchant Username</label>
              <input
                type="text"
                value={settings.bkashUsername || ""}
                onChange={(e) => updateField("bkashUsername", e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">bKash Merchant Password</label>
              <input
                type="password"
                value={settings.bkashPassword || ""}
                onChange={(e) => updateField("bkashPassword", e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono bg-white"
              />
            </div>
          </div>
        )}

        {provider === "aamarpay" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-green-50/50 rounded-xl border border-green-100">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">aamarPay Store ID</label>
              <input
                type="text"
                value={settings.aamarpayStoreId || ""}
                onChange={(e) => updateField("aamarpayStoreId", e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">aamarPay Signature Key</label>
              <input
                type="password"
                value={settings.aamarpaySignatureKey || ""}
                onChange={(e) => updateField("aamarpaySignatureKey", e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono bg-white"
              />
            </div>
          </div>
        )}

        {provider === "stripe" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-purple-50/50 rounded-xl border border-purple-100">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Stripe Publishable Key</label>
              <input
                type="text"
                value={settings.stripePublishableKey || ""}
                onChange={(e) => updateField("stripePublishableKey", e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Stripe Secret Key</label>
              <input
                type="password"
                value={settings.stripeSecretKey || ""}
                onChange={(e) => updateField("stripeSecretKey", e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono bg-white"
              />
            </div>
          </div>
        )}

        {provider === "custom" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-xl border">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Custom Gateway Checkout URL</label>
              <input
                type="text"
                value={settings.customGatewayCheckoutUrl || ""}
                onChange={(e) => updateField("customGatewayCheckoutUrl", e.target.value)}
                placeholder="https://pay.yourdomain.com/checkout"
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Custom Gateway API Key</label>
              <input
                type="password"
                value={settings.customGatewayApiKey || ""}
                onChange={(e) => updateField("customGatewayApiKey", e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono bg-white"
              />
            </div>
          </div>
        )}

        <div className="p-3 bg-gray-50 rounded-lg border text-xs text-gray-600 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
          <span>
            Gateway secret keys (Store Password, App Secret, Secret Key) are stored securely on the backend and never exposed to public storefront visitors.
          </span>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="px-8 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 flex items-center gap-2 shadow-lg shadow-red-600/20"
        >
          <Save className="w-5 h-5" /> Save Payment &amp; Gateway Settings
        </button>
      </div>
    </form>
  );
}
