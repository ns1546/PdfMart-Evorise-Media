import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { settingsAPI } from "../services/api";
import { initAnalytics, trackPageView } from "../services/analytics";

export default function TrackingScripts() {
  const location = useLocation();

  useEffect(() => {
    // Load store settings and initialize tracking tags
    settingsAPI
      .getSettings()
      .then((res) => {
        if (res.data?.success && res.data?.settings) {
          initAnalytics(res.data.settings);
          if (res.data.settings.currencySymbol) {
            localStorage.setItem("store_currency", res.data.settings.currencySymbol);
          }
        }
      })
      .catch((err) => {
        console.warn("[TrackingScripts] Settings fetch error:", err.message);
      });
  }, []);

  useEffect(() => {
    // Fire pageview on route change
    trackPageView(location.pathname + location.search);
  }, [location]);

  return null;
}

