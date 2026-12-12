import { useState, useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";

function DiscountBar() {
  const { settings } = useSettings();
  const [activeIndex, setActiveIndex] = useState(0);

  const list = Array.isArray(settings?.announcements)
    ? settings.announcements.filter((a) => a.isActive && a.text?.trim())
    : settings?.isAnnouncementActive && settings?.announcementText?.trim()
    ? [
        {
          text: settings.announcementText,
          ctaText: settings.announcementCtaText || "Browse PDFs",
          link: settings.announcementLink || "/explore",
          isActive: true,
        },
      ]
    : [];

  useEffect(() => {
    if (list.length <= 1) {
      setActiveIndex(0);
      return;
    }
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % list.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [list.length]);

  if (!settings?.isAnnouncementActive || list.length === 0) {
    return null;
  }

  const current = list[activeIndex % list.length];
  const isShort = (current.text || "").length <= 55;

  return (
    <div className="w-full bg-black text-white flex justify-center px-2 sm:px-4">
      <div
        className={`w-fit max-w-full flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center transition-all ${
          isShort ? "py-1 px-2 text-xs sm:text-sm" : "py-1.5 px-3 text-xs sm:text-sm leading-snug"
        }`}
      >
        <span className="font-medium">{current.text}</span>
        {current.link && (
          <Link
            to={current.link}
            className="inline-flex items-center gap-1 font-semibold text-red-400 hover:text-red-300 hover:underline underline-offset-2 whitespace-nowrap"
          >
            {current.ctaText || "Browse PDFs"}
            <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}

export default DiscountBar;
