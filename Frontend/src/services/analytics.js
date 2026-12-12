/**
 * E-Commerce Analytics & Ads Tracking Engine
 * Supports:
 * - Facebook (Meta) Pixel & Conversions Tracking
 * - Google Analytics 4 (GA4) & Google Ads Conversion Tracking (gtag.js)
 * - Google Tag Manager (GTM)
 * - Domain Verification Tags & Custom Scripts
 */

let initializedSettings = null;

export const initAnalytics = (settings) => {
  if (!settings) return;
  initializedSettings = settings;

  // 1. Meta / Facebook Pixel
  if (settings.isFacebookPixelActive && settings.facebookPixelId) {
    if (!window.fbq) {
      /* eslint-disable */
      (function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)})(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      /* eslint-enable */
    }
    window.fbq('init', settings.facebookPixelId);
    window.fbq('track', 'PageView');
    console.log(`[Analytics] Facebook Pixel initialized: ${settings.facebookPixelId}`);
  }

  // 2. Google Tag (GA4 / Google Ads)
  if (settings.isGoogleTagActive && settings.googleTagId) {
    if (!window.dataLayer) {
      window.dataLayer = window.dataLayer || [];
      function gtag() {
        window.dataLayer.push(arguments);
      }
      window.gtag = gtag;
      gtag('js', new Date());

      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${settings.googleTagId}`;
      document.head.appendChild(script);
    }
    window.gtag('config', settings.googleTagId, {
      currency: settings.currencySymbol || 'BDT',
    });
    console.log(`[Analytics] Google Tag initialized: ${settings.googleTagId}`);
  }

  // 3. Google Tag Manager (GTM)
  if (settings.isGoogleTagActive && settings.googleTagManagerId) {
    /* eslint-disable */
    (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer',settings.googleTagManagerId);
    /* eslint-enable */
  }

  // 4. Meta Domain Verification
  if (settings.facebookDomainVerification) {
    let meta = document.querySelector('meta[name="facebook-domain-verification"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'facebook-domain-verification';
      document.head.appendChild(meta);
    }
    meta.content = settings.facebookDomainVerification;
  }

  // 5. Google Site Verification
  if (settings.googleSiteVerification) {
    let meta = document.querySelector('meta[name="google-site-verification"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'google-site-verification';
      document.head.appendChild(meta);
    }
    meta.content = settings.googleSiteVerification;
  }

  // 6. Custom Header Scripts
  if (settings.customHeaderScript && !document.getElementById('custom-header-script')) {
    const div = document.createElement('div');
    div.id = 'custom-header-script';
    div.innerHTML = settings.customHeaderScript;
    document.head.appendChild(div);
  }
};

/**
 * Track PageView
 */
export const trackPageView = (url) => {
  if (window.fbq && initializedSettings?.isFacebookPixelActive) {
    window.fbq('track', 'PageView');
  }
  if (window.gtag && initializedSettings?.isGoogleTagActive) {
    window.gtag('event', 'page_view', {
      page_path: url || window.location.pathname,
    });
  }
};

/**
 * Track Product View (ViewContent)
 */
export const trackViewContent = (product) => {
  if (!product) return;
  const currency = initializedSettings?.currencySymbol || 'BDT';

  if (window.fbq && initializedSettings?.isFacebookPixelActive) {
    window.fbq('track', 'ViewContent', {
      content_name: product.name,
      content_ids: [product._id || product.id],
      content_type: 'product',
      value: product.price,
      currency: currency === 'Tk' ? 'BDT' : currency,
    });
  }

  if (window.gtag && initializedSettings?.isGoogleTagActive) {
    window.gtag('event', 'view_item', {
      currency: currency === 'Tk' ? 'BDT' : currency,
      value: product.price,
      items: [
        {
          item_id: product._id || product.id,
          item_name: product.name,
          price: product.price,
          quantity: 1,
        },
      ],
    });
  }
};

/**
 * Track Add To Cart
 */
export const trackAddToCart = (product, quantity = 1) => {
  if (!product) return;
  const currency = initializedSettings?.currencySymbol || 'BDT';
  const totalVal = product.price * quantity;

  if (window.fbq && initializedSettings?.isFacebookPixelActive) {
    window.fbq('track', 'AddToCart', {
      content_name: product.name,
      content_ids: [product._id || product.id],
      content_type: 'product',
      value: totalVal,
      currency: currency === 'Tk' ? 'BDT' : currency,
    });
  }

  if (window.gtag && initializedSettings?.isGoogleTagActive) {
    window.gtag('event', 'add_to_cart', {
      currency: currency === 'Tk' ? 'BDT' : currency,
      value: totalVal,
      items: [
        {
          item_id: product._id || product.id,
          item_name: product.name,
          price: product.price,
          quantity,
        },
      ],
    });
  }
};

/**
 * Track Initiate Checkout
 */
export const trackInitiateCheckout = (cart) => {
  if (!cart) return;
  const currency = initializedSettings?.currencySymbol || 'BDT';

  if (window.fbq && initializedSettings?.isFacebookPixelActive) {
    window.fbq('track', 'InitiateCheckout', {
      value: cart.total || 0,
      currency: currency === 'Tk' ? 'BDT' : currency,
      num_items: cart.items?.length || 0,
    });
  }

  if (window.gtag && initializedSettings?.isGoogleTagActive) {
    window.gtag('event', 'begin_checkout', {
      currency: currency === 'Tk' ? 'BDT' : currency,
      value: cart.total || 0,
      items: cart.items?.map((item) => ({
        item_id: item.product?._id || item.product?.id,
        item_name: item.product?.name,
        price: item.price,
        quantity: item.quantity,
      })),
    });
  }
};

/**
 * Track Purchase Conversion
 */
export const trackPurchase = (order) => {
  if (!order) return;
  const currency = initializedSettings?.currencySymbol || 'BDT';

  if (window.fbq && initializedSettings?.isFacebookPixelActive) {
    window.fbq('track', 'Purchase', {
      content_type: 'product',
      value: order.totalPrice,
      currency: currency === 'Tk' ? 'BDT' : currency,
      order_id: order._id,
    });
  }

  if (window.gtag && initializedSettings?.isGoogleTagActive) {
    window.gtag('event', 'purchase', {
      transaction_id: order._id,
      value: order.totalPrice,
      currency: currency === 'Tk' ? 'BDT' : currency,
      items: order.items?.map((item) => ({
        item_id: item.product?._id || item.product,
        item_name: item.name,
        price: item.price,
        quantity: item.quantity,
      })),
    });

    // Google Ads Specific Conversion Event if Conversion ID and Label configured
    if (initializedSettings?.googleAdsConversionId && initializedSettings?.googleAdsConversionLabel) {
      window.gtag('event', 'conversion', {
        send_to: `${initializedSettings.googleAdsConversionId}/${initializedSettings.googleAdsConversionLabel}`,
        value: order.totalPrice,
        currency: currency === 'Tk' ? 'BDT' : currency,
        transaction_id: order._id,
      });
    }
  }
};

