# 🚀 Netlify Deployment Guide for Storefront

This folder contains the complete, production-ready frontend bundle for the MERN E-Commerce store.

---

## 📦 How to Deploy to Netlify (2 Easy Ways)

### Option 1: 1-Click Drag & Drop (Fastest - No Git required)
1. Go to [https://app.netlify.com/drop](https://app.netlify.com/drop) in your web browser.
2. Sign in to your Netlify account (free).
3. Drag and drop this entire `netlify-frontend-upload` folder into the Netlify drop zone.
4. Netlify will instantly upload, host, and give you a live URL (e.g. `https://your-store.netlify.app`).

### Option 2: Connect via GitHub or Netlify CLI
1. If deploying via GitHub, set:
   - **Base directory:** `Frontend`
   - **Build command:** `npm run build`
   - **Publish directory:** `Frontend/dist`
2. The included `_redirects` and `netlify.toml` files are pre-configured to handle client-side React routing so your users can refresh `/explore`, `/cart`, `/checkout`, `/orders`, and `/admin` without encountering 404 errors!

---

## 🌐 Connecting to Your Backend API

When your backend is hosted online (e.g., on Render, Railway, AWS, Heroku, or VPS):

### Method A: Netlify Environment Variable
In your Netlify Dashboard, navigate to:
**Site configuration ➔ Environment variables ➔ Add a variable**:
- **Key:** `VITE_API_URL`
- **Value:** `https://your-backend-domain.com/api`
Then trigger a re-deploy.

### Method B: Runtime Override (Instant - No Re-deploy Needed)
Open your live Netlify site in your browser, press `F12` (Developer Console), and run:
```javascript
localStorage.setItem('API_URL', 'https://your-backend-domain.com/api');
location.reload();
```
The application will immediately route all requests to your online backend!

