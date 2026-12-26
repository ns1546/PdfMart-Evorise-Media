// Auto-select local backend on localhost, and live Render.com backend on Hostinger (pdfmart.evorisemedia.com)
window.__API_URL__ =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
    ? "http://localhost:5000/api"
    : "https://pdfmart-evorise-media-vadv.onrender.com/api";
