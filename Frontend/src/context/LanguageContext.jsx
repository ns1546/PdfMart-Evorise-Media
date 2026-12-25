import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useSettings } from './SettingsContext';

const LANG_STORAGE_KEY = 'pdfmart_user_lang';

const TRANSLATIONS = {
  en: {
    home: 'Home',
    categories: 'Categories',
    shopByCategory: 'Shop by Category',
    viewAll: 'View All',
    downloads: 'Downloads',
    orders: 'Orders',
    myOrders: 'My Orders',
    myDownloads: 'My Downloads & Orders',
    chat: 'Chat',
    account: 'Account',
    profile: 'Profile',
    search: 'Search',
    searchPlaceholder: 'Search PDF books, guides, templates...',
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
    flashDeals: 'Flash PDF Offers',
    bestSelling: 'Best Selling PDFs',
    exploreCollection: 'Explore Our PDF Collection',
    newReleases: 'New PDF Releases',
    customerReviews: 'Authentic Customer Reviews',
    submitReview: 'Submit Review',
    downloadPdf: 'Download',
    openViewLink: 'Open / View Link',
    downloadAll: 'Download All',
    findMyOrders: 'Find My PDFs',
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
    days: 'Days',
    hours: 'Hours',
    mins: 'Mins',
    secs: 'Secs',
    endsIn: 'Ends in',
    emptyCart: 'Your cart is empty',
    continueShopping: 'Continue Shopping',
    proceedToCheckout: 'Proceed to Checkout',
    inStock: 'In Stock',
    available: 'available',
    relatedItems: 'Related Items',
    keyFeatures: 'Key Features',
    whatsappSupport: 'WhatsApp Support',
    downloadApp: 'Download App',
  },
  bn: {
    home: 'হোম',
    categories: 'ক্যাটাগরি',
    shopByCategory: 'ক্যাটাগরি অনুযায়ী দেখুন',
    viewAll: 'সব দেখুন',
    downloads: 'ডাউনলোডস',
    orders: 'অর্ডার',
    myOrders: 'আমার অর্ডার',
    myDownloads: 'আমার ডাউনলোড ও অর্ডার',
    chat: 'চ্যাট',
    account: 'অ্যাকাউন্ট',
    profile: 'প্রোফাইল',
    search: 'খুঁজুন',
    searchPlaceholder: 'পিডিএফ বই, গাইড বা টেমপ্লেট খুঁজুন...',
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
    flashDeals: 'ফ্ল্যাশ পিডিএফ অফার',
    bestSelling: 'সেরা বিক্রিত পিডিএফ',
    exploreCollection: 'আমাদের পিডিএফ কালেকশন',
    newReleases: 'নতুন পিডিএফ রিলিজ',
    customerReviews: 'কাস্টমার রিভিউ',
    submitReview: 'রিভিউ দিন',
    downloadPdf: 'ডাউনলোড',
    openViewLink: 'লিংক দেখুন',
    downloadAll: 'সব ডাউনলোড করুন',
    findMyOrders: 'আমার পিডিএফ খুঁজুন',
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
    days: 'দিন',
    hours: 'ঘণ্টা',
    mins: 'মিনিট',
    secs: 'সেকেন্ড',
    endsIn: 'শেষ হতে বাকি',
    emptyCart: 'আপনার কার্ট খালি',
    continueShopping: 'শপিং চালিয়ে যান',
    proceedToCheckout: 'চেকআউটে যান',
    inStock: 'স্টকে আছে',
    available: 'টি আছে',
    relatedItems: 'সম্পর্কিত পণ্য',
    keyFeatures: 'মূল বৈশিষ্ট্য',
    whatsappSupport: 'হোয়াটসঅ্যাপ সাপোর্ট',
    downloadApp: 'অ্যাপ ডাউনলোড',
  },
};

// Dynamic CMS / Nav / Heading English -> Bangla phrase map
const PHRASE_BN = {
  'Home': 'হোম',
  'All PDFs': 'সব পিডিএফ',
  'Shop All': 'সব পণ্য',
  '🔥 Bundle Deals': '🔥 বান্ডেল ডিলস',
  '🏆 Top Rated PDFs': '🏆 সেরা রেটেড পিডিএফ',
  'About': 'আমাদের সম্পর্কে',
  'Contact': 'যোগাযোগ',
  '📥 My Downloads': '📥 আমার ডাউনলোডস',
  'My Orders': 'আমার অর্ডার',
  "Today's Deals": 'আজকের ডিল',
  "Today's": 'আজকের',
  'Flash PDF Offers': 'ফ্ল্যাশ পিডিএফ অফার',
  'Flash Sales': 'ফ্ল্যাশ সেল',
  'Browse All PDFs': 'সব পিডিএফ দেখুন',
  'View All Products': 'সব পণ্য দেখুন',
  'PDF Categories': 'পিডিএফ ক্যাটাগরি',
  'Categories': 'ক্যাটাগরি',
  'Browse PDF Library': 'পিডিএফ লাইব্রেরি দেখুন',
  'Browse by Categories': 'ক্যাটাগরি অনুযায়ী দেখুন',
  'Most Popular': 'সবচেয়ে জনপ্রিয়',
  'This Month': 'এই মাসে',
  'Best Selling PDFs': 'সেরা বিক্রিত পিডিএফ',
  'Best Selling Products': 'সেরা বিক্রিত পণ্য',
  'View All': 'সব দেখুন',
  'Digital Store': 'ডিজিটাল স্টোর',
  'Our Products': 'আমাদের পণ্য',
  'Explore Our PDF Collection': 'আমাদের পিডিএফ কালেকশন',
  'Explore Our Products': 'আমাদের পণ্য দেখুন',
  'Newly Released': 'সদ্য প্রকাশিত',
  'Featured': 'ফিচার্ড',
  'New PDF Releases': 'নতুন পিডিএফ রিলিজ',
  'New Arrival': 'নতুন কালেকশন',
  'Ends in': 'শেষ হতে বাকি',
  'Offer Ends In': 'অফার শেষ হতে বাকি',
  'Subscribe': 'সাবস্ক্রাইব',
  'Get exclusive PDF bundle offers & updates': 'এক্সক্লুসিভ পিডিএফ বান্ডেল অফার ও আপডেট পান',
  'Enter your email': 'আপনার ইমেইল লিখুন',
  'Support': 'সাপোর্ট',
  'Account': 'অ্যাকাউন্ট',
  'Quick Links': 'কুইক লিংকস',
  'Connect With Us': 'যোগাযোগ করুন',
  'Scan QR or message us on WhatsApp': 'QR স্ক্যান করুন বা হোয়াটসঅ্যাপে মেসেজ দিন',
  'My Account': 'আমার অ্যাকাউন্ট',
  'My Downloads': 'আমার ডাউনলোডস',
  'Login / Register': 'লগইন / রেজিস্টার',
  'Cart': 'কার্ট',
  'Wishlist': 'উইশলিস্ট',
  'Admin Panel': 'অ্যাডমিন প্যানেল',
  'Privacy Policy': 'গোপনীয়তা নীতি',
  'Terms Of Use': 'ব্যবহারের শর্তাবলী',
  'FAQ': 'সাধারণ প্রশ্নাবলী',
  'About EvoRise': 'ইভোরাইজ সম্পর্কে',
  'Contact Us': 'যোগাযোগ করুন',
  'Instant Digital PDFs': 'তাৎক্ষণিক ডিজিটাল পিডিএফ',
  'Curated eBooks, study guides & ready-to-use templates': 'বাছাইকৃত ই-বুক, স্টাডি গাইড ও রেডি টেমপ্লেট',
  'Search PDF books, guides, templates...': 'পিডিএফ বই, গাইড বা টেমপ্লেট খুঁজুন...',
  'Search PDF books, guides...': 'পিডিএফ বই, গাইড খুঁজুন...',
  'Search products...': 'পণ্য খুঁজুন...',
  'Powered by EvoRise Media': 'ইভোরাইজ মিডিয়া দ্বারা পরিচালিত',
  'A Concern of EvoRise Media': 'ইভোরাইজ মিডিয়ার একটি প্রতিষ্ঠান',
  'WhatsApp Support': 'হোয়াটসঅ্যাপ সাপোর্ট',
  'WhatsApp Chat ↗': 'হোয়াটসঅ্যাপ চ্যাট ↗',
  '📱 Download App': '📱 অ্যাপ ডাউনলোড',
  'INSTANT PDF DELIVERY': 'তাৎক্ষণিক পিডিএফ ডেলিভারি',
  '24/7 CUSTOMER SUPPORT': '২৪/৭ কাস্টমার সাপোর্ট',
  'VERIFIED QUALITY': 'যাচাইকৃত মান',
};

const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (key, fallback) => fallback || key,
  tr: (text) => text,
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

  const tr = useCallback(
    (text) => {
      if (!text || lang !== 'bn') return text;
      const trimmed = String(text).trim();
      return PHRASE_BN[trimmed] || text;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t, tr }}>
      {children}
    </LanguageContext.Provider>
  );
};
