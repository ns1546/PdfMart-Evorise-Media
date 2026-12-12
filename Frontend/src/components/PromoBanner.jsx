import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import AD from "../assets/images/ad.jpg";
import { bannerAPI } from "../services/api";
import { resolveImageUrl } from "../utils/imageUrl";

const PROMO_END_KEY = "promo_banner_end_ts";

export default function PromoBanner() {
  const [promo, setPromo] = useState({
    title: "Enhance Your Music Experience",
    subtitle: "Special offer • Save 30%",
    tag: "Categories",
    ctaText: "Buy Now!",
    link: "/explore?sortBy=discount",
    imageUrl: AD,
  });

  const [secondsLeft, setSecondsLeft] = useState(() => {
    if (typeof window === "undefined") return 5 * 86400;
    const saved = Number(localStorage.getItem(PROMO_END_KEY) || 0);
    const now = Date.now();
    if (saved > now) return Math.floor((saved - now) / 1000);
    const end = now + 5 * 86400 * 1000;
    localStorage.setItem(PROMO_END_KEY, String(end));
    return 5 * 86400;
  });

  useEffect(() => {
    bannerAPI
      .getBanners({ type: "promo" })
      .then((res) => {
        if (res.data?.success && res.data.banners.length > 0) {
          setPromo(res.data.banners[0]);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const saved = Number(localStorage.getItem(PROMO_END_KEY) || 0);
      setSecondsLeft(Math.max(0, Math.floor((saved - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const days = Math.floor(secondsLeft / 86400);
  const hours = Math.floor((secondsLeft % 86400) / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;

  const promoImage = resolveImageUrl(promo.imageUrl, AD);

  const circles = [
    { val: String(days).padStart(2, "0"), label: "Days" },
    { val: String(hours).padStart(2, "0"), label: "Hours" },
    { val: String(mins).padStart(2, "0"), label: "Minutes" },
    { val: String(secs).padStart(2, "0"), label: "Seconds" },
  ];

  return (
    <div
      className="relative overflow-hidden rounded-xl bg-gray-900 text-white w-full min-h-[280px] sm:min-h-[340px] md:h-[380px]"
    >
      <img
        src={promoImage}
        alt={promo.title}
        className="absolute inset-0 w-full h-full object-cover opacity-30"
      />
      <div className="relative flex flex-col justify-center h-full p-6 sm:p-8 md:p-12">
        <p className="text-green-400 font-semibold text-base sm:text-lg mb-2">
          {promo.tag || "Categories"}
        </p>
        <h3 className="mt-2 text-2xl sm:text-3xl md:text-5xl font-bold max-w-xl leading-tight">
          {promo.title}
        </h3>
        {promo.subtitle && (
          <p className="mt-2 text-white/80 text-sm sm:text-base max-w-lg">
            {promo.subtitle}
          </p>
        )}
        <div className="flex gap-2 sm:gap-4 mt-6 sm:mt-8 flex-wrap">
          {circles.map((c, i) => (
            <div
              key={i}
              className="bg-white text-gray-900 rounded-full w-14 h-14 sm:w-20 sm:h-20 flex flex-col items-center justify-center font-bold text-sm sm:text-lg"
            >
              <span>{c.val}</span>
              <span className="text-[10px] sm:text-xs font-normal">{c.label}</span>
            </div>
          ))}
        </div>
        <Link
          to={promo.link || "/explore"}
          className="mt-6 sm:mt-8 px-6 sm:px-8 py-2.5 sm:py-3 rounded bg-green-500 font-semibold text-white w-max hover:bg-green-600 transition text-sm sm:text-base"
        >
          {promo.ctaText || "Buy Now!"}
        </Link>
      </div>
    </div>
  );
}
