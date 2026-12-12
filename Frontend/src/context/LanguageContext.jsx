import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useSettings } from './SettingsContext';

const LANG_STORAGE_KEY = 'pdfmart_user_lang';

const TRANSLATIONS = {
  en: {
    home: 'Home',
    categories: 'Categories',
    viewAll: 'View All',
    downloads: 'Downloads',
    orders: 'Orders',
    myDownloads: 'My Downloads & Orders',
    chat: 'Chat',
    account: 'Account',
    profile: 'Profile',
    search: 'Search',
    searchPlaceholder: 'Search products...',
    buyNow: 'Buy Now',
    addToCart: 'Add to Cart',
    outOfStock: 'Out of Stock',
    qty: 'Qty',
    checkout: 'Checkout',
    placeOrder: 'Place Order',
    placingOrder: 'Placing Order...',
    cart: 'Cart',
    wishlist: 'Wishlist',
    login: 'Sign In',
    signup: 'Sign Up',
    logout: 'Logout',
    adminPanel: 'Admin Panel',
    flashDeals: 'Flash Offers',
    bestSelling: 'Best Selling',
    exploreCollection: 'Explore Collection',
    newReleases: 'New Releases',
    customerReviews: 'Authentic Customer Reviews',
    submitReview: 'Submit Review',
    downloadPdf: 'Download',
    openViewLink: 'Open / View Link',
    downloadAll: 'Download All',
    findMyOrders: 'Find My Orders',
    subscribe: 'Subscribe',
    support: 'Support',
    quickLinks: 'Quick Links',
    connectWithUs: 'Connect With Us',
    total: 'Total',
    subtotal: 'Subtotal',
    discount: 'Discount',
    shipping: 'Shipping',
    free: 'Free',
    fullName: 'Full Name',
    phone: 'Phone Number',
    emailOptional: 'Email (Optional — helps recover orders if phone changes)',
    paymentMethod: 'Payment Method',
    billingDetails: 'Billing & Delivery Details',
    orderSummary: 'Order Summary',
    createFreeAccount: 'Create Free Account',
    allProducts: 'All Products',
  },
  bn: {
    home: 'হোম',
    categories: 'ক্যাটাগরি',
    viewAll: 'সব দেখুন',
    downloads: 'ডাউনলোডস',
    orders: 'অর্ডার',
    myDownloads: 'আমার ডাউনলোড ও অর্ডার',
    chat: 'চ্যাট',
    account: 'অ্যাকাউন্ট',
    profile: 'প্রোফাইল',
    search: 'খুঁজুন',
    searchPlaceholder: 'পণ্য বা পিডিএফ খুঁজুন...',
    buyNow: 'এখনই কিনুন',
    addToCart: 'কার্টে যোগ করুন',
    outOfStock: 'স্টক শেষ',
    qty: 'পরিমাণ',
    checkout: 'চেকআউট',
    placeOrder: 'অর্ডার কনফার্ম করুন',
    placingOrder: 'অর্ডার হচ্ছে...',
    cart: 'কার্ট',
    wishlist: 'উইশলিস্ট',
    login: 'লগইন',
    signup: 'সাইন আপ',
    logout: 'লগআউট',
    adminPanel: 'অ্যাডমিন প্যানেল',
    flashDeals: 'ফ্ল্যাশ অফার',
    bestSelling: 'বেস্ট সেলিং',
    exploreCollection: 'আমাদের কালেকশন',
    newReleases: 'নতুন রিলিজ',
    customerReviews: 'কাস্টমার রিভিউ',
    submitReview: 'রিভিউ দিন',
    downloadPdf: 'ডাউনলোড',
    openViewLink: 'লিংক দেখুন',
    downloadAll: 'সব ডাউনলোড করুন',
    findMyOrders: 'অর্ডার খুঁজুন',
    subscribe: 'সাবস্ক্রাইব',
    support: 'সাপোর্ট',
    quickLinks: 'কুইক লিংকস',
    connectWithUs: 'যোগাযোগ করুন',
    total: 'সর্বমোট',
    subtotal: 'সাবটোটাল',
    discount: 'ডিসকাউন্ট',
    shipping: 'ডেলিভারি চার্জ',
    free: 'ফ্রি',
    fullName: 'পূর্ণ নাম',
    phone: 'মোবাইল নম্বর',
    emailOptional: 'ইমেইল (ঐচ্ছিক — নম্বর বদলালেও অর্ডার ফিরে পাবেন)',
    paymentMethod: 'পেমেন্ট মাধ্যম',
    billingDetails: 'গ্রাহকের তথ্য',
    orderSummary: 'অর্ডার সামারি',
    createFreeAccount: 'ফ্রি অ্যাকাউন্ট খুলুন',
    allProducts: 'সব পণ্য',
  },
};

const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (key, fallback) => fallback || key,
});

export const useLanguage = () => useContext(LanguageContext);

export const LanguageProvider = ({ children }) => {
  const { settings } = useSettings();
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'bn') return saved;
    } catch {}
    return settings?.defaultLanguage === 'bn' ? 'bn' : 'en';
  });

  // Follow Admin's defaultLanguage when visitor hasn't chosen a manual override
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (!saved && (settings?.defaultLanguage === 'en' || settings?.defaultLanguage === 'bn')) {
        setLangState(settings.defaultLanguage);
      }
    } catch {}
  }, [settings?.defaultLanguage]);

  const setLang = useCallback((nextLang) => {
    const valid = nextLang === 'bn' ? 'bn' : 'en';
    setLangState(valid);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, valid);
    } catch {}
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'bn' : 'en');
  }, [lang, setLang]);

  const t = useCallback(
    (key, fallback) => {
      return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || fallback || key;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};
