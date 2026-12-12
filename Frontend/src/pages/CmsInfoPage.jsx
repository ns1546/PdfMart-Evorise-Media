import { Link } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";

export default function CmsInfoPage({ pageKey, title }) {
  const { settings } = useSettings();
  const content = settings?.[pageKey] || "";

  return (
    <div className="min-h-screen bg-[#fafafa] py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-sm text-gray-500 mb-4">
          <Link to="/" className="hover:text-black">
            Home
          </Link>{" "}
          / <span className="text-black font-medium">{title}</span>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 sm:p-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">{title}</h1>
          <div className="text-gray-700 leading-relaxed whitespace-pre-line text-base">
            {content}
          </div>
        </div>
      </div>
    </div>
  );
}
