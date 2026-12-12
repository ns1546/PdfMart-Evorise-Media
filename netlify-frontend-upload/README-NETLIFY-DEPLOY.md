# 🚀 Evorise Solutions — Multi-Theme E-Commerce Netlify Deployment Guide

**Developed by Evorise Solutions**  
*© Copyright 2026 Evorise Solutions. All rights reserved.*

---

## 🌟 What Is Inside This Folder?
This folder is a unified, production-ready static site bundle containing **3 distinct E-Commerce storefronts** connected through a central Hub with live iframe previewing, device toggles, and cross-store floating switchers:

| Route | Storefront | Technology / Focus | Features |
|---|---|---|---|
| `/` | **Multi-Theme Hub** | Master Switcher Portal | Live interactive sandbox, device modes (desktop/tablet/mobile), direct theme launch cards |
| `/theme1/` | **Theme 1: Tech Flagship** | Next.js Modern Architecture | Modern electronics & gadgets, interactive slide-out cart drawer, dynamic BDT/USD switch, instant search |
| `/theme2/` | **Theme 2: MERN Retail** | Vite + React + Redux | Fashion & retail marketplace, Bangladeshi Tk (৳) currency, bKash & Nagad checkout, Facebook Pixel & Google Ads |
| `/theme3/` | **Theme 3: GhorerBazar** | React + Tailwind | Organic farm-fresh marketplace, 75 authentic items, Bengali UI, 1-page checkout with Cash on Delivery |

---

## ⚡ How to Deploy to Netlify (Drag-and-Drop) in 30 Seconds

1. Open your browser and go to **[https://app.netlify.com/drop](https://app.netlify.com/drop)** (log in to your Netlify account).
2. Open Windows File Explorer and navigate to:
   ```
   G:\Download Official\New folder (24)\netlify-multitheme-portal
   ```
   *(or `G:\Download Official\New folder (24)\fullstack-ecommerce-mern\netlify-frontend-upload`)*
3. **Drag and drop** this entire folder directly into the Netlify Drop box in your browser.
4. Netlify will immediately upload and assign you a live production URL (e.g., `https://evorise-multitheme-xxxxxx.netlify.app`).
5. Open the URL:
   - The **Evorise Multi-Theme Hub** will appear at `/`.
   - Click **⚡ Theme 1**, **🛍️ Theme 2**, or **🌾 Theme 3** to switch between them instantly.
   - At the bottom-right corner of every page, the **Floating Evorise Switcher Dock** allows you to jump back to the Hub or between any theme at any time!

---

## ⚙️ Routing Configuration Included
This directory includes both `_redirects` and `netlify.toml` pre-configured for SPA routing:
```
/theme1/*    /theme1/index.html   200
/theme2/*    /theme2/index.html   200
/theme3/*    /theme3/index.html   200
/*           /index.html          200
```
This guarantees that refreshing any sub-route or navigating through browser back/forward buttons works without 404 errors.

---
**Evorise Solutions** — Transforming Digital Commerce.

