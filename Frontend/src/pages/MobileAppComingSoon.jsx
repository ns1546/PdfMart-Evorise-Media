import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Smartphone, Sparkles, ArrowRight, Bell } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useSettings } from "../context/SettingsContext";
import { resolveImageUrl } from "../utils/imageUrl";

export default function MobileAppComingSoon() {
  const { settings } = useSettings();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center bg-[#fafafa] px-4 text-center">
        <div className="w-16 h-16 rounded-full border-4 border-red-200 border-t-red-600 animate-spin mb-5" />
        <h2 className="text-xl font-bold text-gray-900">Loading PDFMart Mobile App...</h2>
        <p className="text-sm text-gray-500 mt-1">Checking Android &amp; iOS availability</p>
      </div>
    );
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center bg-gradient-to-br from-[#fafafa] via-white to-red-50/40 px-4 py-14">
      <div className="max-w-xl w-full bg-white rounded-3xl shadow-xl border border-gray-100 p-8 sm:p-12 text-center space-y-6">
        <div className="flex justify-center">
          <img
            src={resolveImageUrl(settings?.storeLogoUrl || "/pdfmart-logo.png", "/pdfmart-logo.png")}
            alt={settings?.storeName || "PDFMart"}
            className="h-24 w-auto object-contain"
          />
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider">
          <Sparkles className="w-4 h-4" />
          In Active Development
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 leading-tight">
          Mobile App Coming Very Soon!
        </h1>

        <p className="text-gray-600 text-base leading-relaxed">
          We are crafting the official <strong>PDFMart</strong> Android &amp; iOS app so you can read,
          download, and manage your digital PDFs on the go. In the meantime, enjoy full instant
          downloads right here on{" "}
          <span className="font-semibold text-gray-900">
            {settings?.storeDomain || "pdfmart.evorisemedia.com"}
          </span>
          .
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="p-4 rounded-2xl border bg-gray-50 flex items-center gap-3 text-left">
            <Smartphone className="w-8 h-8 text-green-600 flex-shrink-0" />
            <div>
              <p className="font-bold text-sm text-gray-900">Android App</p>
              <p className="text-xs text-gray-500">Google Play — Coming Soon</p>
            </div>
          </div>
          <div className="p-4 rounded-2xl border bg-gray-50 flex items-center gap-3 text-left">
            <Bell className="w-8 h-8 text-blue-600 flex-shrink-0" />
            <div>
              <p className="font-bold text-sm text-gray-900">iOS App</p>
              <p className="text-xs text-gray-500">App Store — Coming Soon</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Link
            to="/explore"
            className="px-6 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition inline-flex items-center justify-center gap-2"
          >
            Browse All PDFs <ArrowRight className="w-4 h-4" />
          </Link>
          {settings?.storeWhatsapp && (
            <a
              href={settings.storeWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 transition inline-flex items-center justify-center gap-2"
            >
              <FaWhatsapp size={18} /> Get Notified on WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
