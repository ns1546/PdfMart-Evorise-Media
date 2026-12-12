import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { settingsAPI, pagesAPI } from '../services/api';

const DEFAULT_SETTINGS = {
  storeName: 'PDFMart',
  storeDomain: 'pdfmart.evorisemedia.com',
  storeLogoUrl: '/pdfmart-logo.png',
  storeFaviconUrl: '/pdfmart-logo.png',
  concernBadgeText:
    'A Concern of EvoRise Media • Mother Company: EvoRise Solutions (EvoRise Media & PDFHub)',
  developerName: 'EvoRise Solutions',
  copyrightText:
    '© 2026 PDFMart (pdfmart.evorisemedia.com) — A Concern of EvoRise Media & EvoRise Solutions. All rights reserved.',
  storeTagline: 'Digital PDF Books, Guides & Templates | A Concern of EvoRise Media',
  storeEmail: 'helloevorisesolutions@gmail.com',
  storePhone: '+880 1607 084155',
  storeWhatsapp: 'https://wa.me/8801607084155',
  storeAddress: 'House 127, Road 10, Niketon, Gulshan 1, Dhaka 1212, Bangladesh',
  currencySymbol: '৳',
  freeShippingThreshold: 0,
  standardShippingFee: 0,
  paymentMode: 'manual',
  enableCOD: false,
  enableBkash: true,
  enableNagad: true,
  enableCard: false,
  enableReviews: true,
  bkashNumber: '01841411474',
  nagadNumber: '01841411474',
  requireTrxId: false,
  instantPdfOnNumberSubmit: false,
  automatedGatewayProvider: 'sslcommerz',
  automatedGatewayLabel: 'Pay Online (bKash / Nagad / Card)',
  automatedGatewaySandbox: true,
  checkoutNote:
    'Instant PDF download link unlocks in My Downloads immediately after payment confirmation.',
  announcementText:
    '🔥 Instant PDF Downloads — Use Code EVORISE10 for 10% OFF | A Concern of EvoRise Media & EvoRise Solutions',
  announcementCtaText: 'Browse PDFs',
  announcementLink: '/explore',
  isAnnouncementActive: true,
  announcements: [
    {
      text: '🔥 Instant PDF Downloads — Use Code EVORISE10 for 10% OFF',
      ctaText: 'Browse PDFs',
      link: '/explore',
      isActive: true,
    },
  ],
  navLinks: [
    { label: 'Home', path: '/', highlight: 'none' },
    { label: 'All PDFs', path: '/explore', highlight: 'none' },
    { label: '🔥 Bundle Deals', path: '/explore?sortBy=discount', highlight: 'orange' },
    { label: '🏆 Top Rated PDFs', path: '/explore?sortBy=rating', highlight: 'amber' },
    { label: 'About', path: '/about', highlight: 'none' },
    { label: 'Contact', path: '/contact', highlight: 'none' },
  ],
  navHomeText: 'Home',
  navShopText: 'All PDFs',
  navDealsText: '🔥 Bundle Deals',
  navBestSellersText: '🏆 Top Rated PDFs',
  navOrdersText: '📥 My Downloads',
  navAboutText: 'About',
  navContactText: 'Contact',
  searchPlaceholder: 'Search PDF books, guides, templates...',
  flashSalesLabel: "Today's Deals",
  flashSalesTitle: 'Flash PDF Offers',
  flashSalesCtaText: 'Browse All PDFs',
  flashSaleCountdownEnabled: true,
  flashSaleEndTime: '',
  flashSaleCountdownLabel: 'Ends in',
  categoriesLabel: 'PDF Categories',
  categoriesTitle: 'Browse PDF Library',
  bestSellingLabel: 'Most Popular',
  bestSellingTitle: 'Best Selling PDFs',
  bestSellingCtaText: 'View All',
  exploreLabel: 'Digital Store',
  exploreTitle: 'Explore Our PDF Collection',
  exploreCtaText: 'View All PDFs',
  newArrivalLabel: 'Newly Released',
  newArrivalTitle: 'New PDF Releases',
  showNewArrivalSection: true,
  homeCustomSections: [
    {
      badge: 'Mother Company & Ecosystem',
      title: 'Powered by EvoRise Solutions',
      subtitle: 'PDFMart & PDFHub are official concerns of EvoRise Media under EvoRise Solutions.',
      body: 'Every digital PDF resource, study guide, marketing blueprint, and creative template is curated and verified by our editorial and engineering teams at EvoRise Media & EvoRise Solutions.',
      ctaText: 'Explore All PDFs',
      ctaLink: '/explore',
      imageUrl: '',
    },
  ],
  serviceFeatures: [
    {
      title: 'INSTANT PDF DELIVERY',
      desc: 'Download your purchased PDFs immediately from My Downloads — zero shipping wait.',
      icon: 'zap',
    },
    {
      title: '24/7 EVORISE SUPPORT',
      desc: 'Reach us via WhatsApp (+880 1607 084155) or email anytime.',
      icon: 'headset',
    },
    {
      title: 'VERIFIED & SECURE FILES',
      desc: 'High-resolution PDFs backed by EvoRise Media & EvoRise Solutions.',
      icon: 'shield',
    },
  ],
  service1Title: 'INSTANT PDF DELIVERY',
  service1Desc: 'Download your purchased PDFs immediately from My Downloads',
  service2Title: '24/7 EVORISE SUPPORT',
  service2Desc: 'WhatsApp & Email support: +880 1607 084155',
  service3Title: 'VERIFIED DIGITAL FILES',
  service3Desc: 'Curated by EvoRise Media & EvoRise Solutions',
  footerSubscribeTitle: 'Subscribe',
  footerSubscribeText: 'Get exclusive PDF bundle offers & updates',
  footerSubscribePlaceholder: 'Enter your email',
  footerSupportTitle: 'Support',
  footerAccountTitle: 'Account',
  footerQuickLinkTitle: 'Quick Links',
  footerQuickLinks: [
    { label: 'Privacy Policy', path: '/privacy' },
    { label: 'Terms Of Use', path: '/terms' },
    { label: 'FAQ', path: '/faq' },
    { label: 'About EvoRise', path: '/about' },
    { label: 'Contact Us', path: '/contact' },
  ],
  footerAppTitle: 'Connect With Us',
  footerAppSubtitle: 'Scan QR or message us on WhatsApp for instant PDF help',
  footerPlayStoreUrl: 'https://evorisemedia.com',
  footerAppStoreUrl: 'https://wa.me/8801607084155',
  aboutPageTitle: 'About PDFMart & EvoRise',
  aboutParagraph1:
    'PDFMart (pdfmart.evorisemedia.com) is your dedicated digital PDF marketplace—bringing high-value eBooks, actionable marketing blueprints, academic guides, and professional templates with instant access.',
  aboutParagraph2:
    'PDFMart operates as a proud concern of EvoRise Media (evorisemedia.com). Both EvoRise Media and PDFHub are official concerns of our mother company, EvoRise Solutions—delivering trusted digital products, media, and software solutions.',
  aboutHighlightBox:
    'PDFMart (pdfmart.evorisemedia.com) is a concern of EvoRise Media. EvoRise Media & PDFHub operate under mother company EvoRise Solutions.',
  aboutImageUrl:
    'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80',
  aboutStats: [
    { label: '500+', desc: 'Curated Digital PDFs' },
    { label: '15k+', desc: 'Instant PDF Downloads' },
    { label: '100%', desc: 'Verified by EvoRise Media' },
    { label: '24/7', desc: 'WhatsApp & Email Support' },
  ],
  aboutTeam: [
    {
      name: 'EvoRise Solutions',
      role: 'Mother Company (Tech & Digital Infrastructure)',
      img: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'EvoRise Media',
      role: 'Parent Media Concern (evorisemedia.com)',
      img: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'PDFHub & PDFMart',
      role: 'Digital PDF Publishing & Distribution',
      img: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80',
    },
  ],
  contactCallTitle: 'Call or WhatsApp Us',
  contactCallSubtitle: 'We are available 24/7 via Phone & WhatsApp (+880 1607 084155).',
  contactWriteTitle: 'Write To EvoRise Media',
  contactWriteSubtitle: 'Fill out our form or email helloevorisesolutions@gmail.com for quick support.',
  contactFormButtonText: 'Send Message',
  authLoginTitle: 'Sign in to PDFMart',
  authLoginSubtitle: 'Access your purchased PDFs & instant downloads',
  authSignupTitle: 'Create your PDFMart account',
  authSignupSubtitle: 'Join PDFMart (A Concern of EvoRise Media & EvoRise Solutions)',
  authForgotTitle: 'Reset your password',
  authForgotSubtitle: "Enter your email address and we'll send you a password reset link.",
  privacyPolicyContent:
    'PDFMart (pdfmart.evorisemedia.com), a concern of EvoRise Media under mother company EvoRise Solutions, respects your privacy. Your account and purchase details are encrypted via Firebase Authentication and used solely to deliver your digital PDF products and customer support.',
  termsOfUseContent:
    'All digital PDF files sold on PDFMart (pdfmart.evorisemedia.com) are licensed for personal or single-buyer use unless explicitly marked with commercial rights. Unauthorized redistribution is prohibited. Operated by EvoRise Media & PDFHub under EvoRise Solutions.',
  faqContent:
    'Q: How do I download my PDF after purchase?\nA: Go to My Downloads (/orders) right after checkout—your PDF download button appears there.\n\nQ: Who operates PDFMart?\nA: PDFMart (pdfmart.evorisemedia.com) is a concern of EvoRise Media. Both EvoRise Media and PDFHub are concerns of mother company EvoRise Solutions.\n\nQ: How can I contact support?\nA: Call or WhatsApp +880 1607 084155 or email helloevorisesolutions@gmail.com.',
  socialFacebook: 'https://www.facebook.com/EvoRiseMedia',
  socialTwitter: 'https://www.facebook.com/EvoRiseSolutions/',
  socialInstagram: 'https://www.instagram.com/evorise.solutions',
  socialYoutube: 'https://youtube.com/@evorisemarketingagency',
  socialLinkedin: 'https://www.facebook.com/EvoRiseSolutions/',
};

const SettingsContext = createContext({
  settings: DEFAULT_SETTINGS,
  customPages: [],
  loading: true,
  refreshSettings: async () => {},
});

export const useSettings = () => useContext(SettingsContext);

const SETTINGS_CACHE_KEY = 'pdfmart_settings_cache_v1';
const PAGES_CACHE_KEY = 'pdfmart_pages_cache_v1';

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(() => {
    try {
      const cached = localStorage.getItem(SETTINGS_CACHE_KEY);
      return cached ? { ...DEFAULT_SETTINGS, ...JSON.parse(cached) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  const [customPages, setCustomPages] = useState(() => {
    try {
      const cached = localStorage.getItem(PAGES_CACHE_KEY);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(false);

  const refreshSettings = useCallback(async () => {
    try {
      const [setRes, pageRes] = await Promise.all([
        settingsAPI.getSettings(),
        pagesAPI.getPages().catch(() => ({ data: { pages: [] } })),
      ]);

      if (pageRes.data?.pages) {
        setCustomPages(pageRes.data.pages);
        try {
          localStorage.setItem(PAGES_CACHE_KEY, JSON.stringify(pageRes.data.pages));
        } catch {}
      }

      if (setRes.data?.success && setRes.data?.settings) {
        const merged = { ...DEFAULT_SETTINGS, ...setRes.data.settings };
        setSettings(merged);
        try {
          localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(merged));
        } catch {}
        if (typeof window !== 'undefined' && merged.currencySymbol) {
          localStorage.setItem('store_currency', merged.currencySymbol);
        }
        if (typeof document !== 'undefined') {
          if (merged.storeName) {
            document.title = merged.storeTagline
              ? `${merged.storeName} — ${merged.storeTagline}`
              : merged.storeName;
          }
          if (merged.storeFaviconUrl) {
            let link = document.querySelector("link[rel~='icon']");
            if (!link) {
              link = document.createElement('link');
              link.rel = 'icon';
              document.head.appendChild(link);
            }
            link.href = merged.storeFaviconUrl;
          }
        }
      }
    } catch {
      // Keep default settings on error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, customPages, loading, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};
