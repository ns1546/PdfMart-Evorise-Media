import { useEffect, useState } from "react";

function pad(n) {
  return Math.max(0, n).toString().padStart(2, "0");
}

const STORAGE_KEY = "flash_sale_end_ts";

export default function CountdownTimer({ minutes = 180 }) {
  const [time, setTime] = useState(() => {
    if (typeof window === "undefined") return minutes * 60;
    const saved = Number(sessionStorage.getItem(STORAGE_KEY) || 0);
    const now = Date.now();
    if (saved > now) {
      return Math.floor((saved - now) / 1000);
    }
    const end = now + minutes * 60 * 1000;
    sessionStorage.setItem(STORAGE_KEY, String(end));
    return minutes * 60;
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const saved = Number(sessionStorage.getItem(STORAGE_KEY) || 0);
      const diff = Math.max(0, Math.floor((saved - Date.now()) / 1000));
      setTime(diff);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const days = Math.floor(time / 86400);
  const hours = Math.floor((time % 86400) / 3600);
  const mins = Math.floor((time % 3600) / 60);
  const secs = time % 60;

  return (
    <div className="flex items-center gap-4 text-center">
      <div>
        <div className="text-2xl font-bold text-gray-900">{pad(days)}</div>
        <div className="text-xs text-gray-500">Days</div>
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900">{pad(hours)}</div>
        <div className="text-xs text-gray-500">Hours</div>
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900">{pad(mins)}</div>
        <div className="text-xs text-gray-500">Minutes</div>
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900">{pad(secs)}</div>
        <div className="text-xs text-gray-500">Seconds</div>
      </div>
    </div>
  );
}
