import { useEffect, useState } from "react";
import { useLanguage } from "../context/LanguageContext";

function pad(n) {
  return Math.max(0, n).toString().padStart(2, "0");
}

const STORAGE_KEY = "flash_sale_end_ts";

function getTargetTimestamp(endTime, minutes) {
  if (endTime) {
    const parsed = new Date(endTime).getTime();
    if (!Number.isNaN(parsed)) return parsed;
  }
  if (typeof window === "undefined") return Date.now() + minutes * 60 * 1000;
  const saved = Number(sessionStorage.getItem(STORAGE_KEY) || 0);
  const now = Date.now();
  if (saved > now) return saved;
  const end = now + minutes * 60 * 1000;
  sessionStorage.setItem(STORAGE_KEY, String(end));
  return end;
}

export default function CountdownTimer({
  endTime = "",
  enabled = true,
  label = "",
  compact = false,
  minutes = 180,
}) {
  const { t, tr } = useLanguage();
  const [secondsLeft, setSecondsLeft] = useState(() => {
    const target = getTargetTimestamp(endTime, minutes);
    return Math.max(0, Math.floor((target - Date.now()) / 1000));
  });

  useEffect(() => {
    if (!enabled) return;
    const update = () => {
      const target = getTargetTimestamp(endTime, minutes);
      setSecondsLeft(Math.max(0, Math.floor((target - Date.now()) / 1000)));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [endTime, enabled, minutes]);

  if (!enabled) return null;

  const days = Math.floor(secondsLeft / 86400);
  const hours = Math.floor((secondsLeft % 86400) / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;

  if (compact) {
    return (
      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold">
        {label && <span className="text-gray-600 font-semibold">{tr(label)}</span>}
        <div className="inline-flex items-center gap-1">
          {days > 0 && (
            <>
              <span className="px-1.5 py-0.5 rounded bg-red-600 text-white">{pad(days)}d</span>
              <span className="text-red-600">:</span>
            </>
          )}
          <span className="px-1.5 py-0.5 rounded bg-gray-900 text-white">{pad(hours)}h</span>
          <span className="text-gray-700">:</span>
          <span className="px-1.5 py-0.5 rounded bg-gray-900 text-white">{pad(mins)}m</span>
          <span className="text-gray-700">:</span>
          <span className="px-1.5 py-0.5 rounded bg-red-600 text-white">{pad(secs)}s</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 text-center">
      {label && (
        <span className="text-xs font-bold uppercase tracking-wider text-red-600 mr-1">
          {tr(label)}
        </span>
      )}
      <div className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 shadow-2xs min-w-[52px]">
        <div className="text-xl font-extrabold text-gray-900 leading-none">{pad(days)}</div>
        <div className="text-[10px] font-semibold text-gray-500 mt-0.5">{t("days")}</div>
      </div>
      <div className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 shadow-2xs min-w-[52px]">
        <div className="text-xl font-extrabold text-gray-900 leading-none">{pad(hours)}</div>
        <div className="text-[10px] font-semibold text-gray-500 mt-0.5">{t("hours")}</div>
      </div>
      <div className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 shadow-2xs min-w-[52px]">
        <div className="text-xl font-extrabold text-gray-900 leading-none">{pad(mins)}</div>
        <div className="text-[10px] font-semibold text-gray-500 mt-0.5">{t("mins")}</div>
      </div>
      <div className="bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 shadow-2xs min-w-[52px]">
        <div className="text-xl font-extrabold text-red-600 leading-none">{pad(secs)}</div>
        <div className="text-[10px] font-semibold text-red-500 mt-0.5">{t("secs")}</div>
      </div>
    </div>
  );
}
