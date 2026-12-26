import mongoose from 'mongoose';

const siteSettingSchema = new mongoose.Schema(
  {
    // General Store Identity & Branding (PDFMart — pdfmart.evorisemedia.com)
    storeName: { type: String, default: 'PDFMart' },
    storeDomain: { type: String, default: 'pdfmart.evorisemedia.com' },
    storeLogoUrl: { type: String, default: '/pdfmart-logo.png' },
    storeFaviconUrl: { type: String, default: '/pdfmart-logo.png' },
    concernBadgeText: {
      type: String,
      default: 'A Concern of EvoRise Media • A Concern of EvoRise Media',
    },
    developerName: { type: String, default: 'EvoRise Media' },
    copyrightText: {
      type: String,
      default: '© 2026 PDFMart (pdfmart.evorisemedia.com) — A Concern of EvoRise Media. All rights reserved.',
    },
    storeTagline: {
      type: String,
      default: 'Premium Digital PDF Books, Guides & Templates | A Concern of EvoRise Media',
    },
    storeEmail: { type: String, default: 'support@evorisemedia.com' },
    storePhone: { type: String, default: '+880 1607 084155' },
    storeWhatsapp: { type: String, default: 'https://wa.me/8801607084155' },
    storeAddress: {
      type: String,
      default: 'House 127, Road 10, Niketon, Gulshan 1, Dhaka 1212, Bangladesh',
    },

    // Currency & Pricing
    currencySymbol: { type: String, default: '৳' },
    freeShippingThreshold: { type: Number, default: 0 },
    standardShippingFee: { type: Number, default: 0 },

    // Payment Methods & Automated Gateway Configuration
    paymentMode: { type: String, enum: ['manual', 'automated', 'both'], default: 'manual' },
    enableCOD: { type: Boolean, default: false },
    enableBkash: { type: Boolean, default: true },
    enableNagad: { type: Boolean, default: true },
    enableCard: { type: Boolean, default: false },
    enableReviews: { type: Boolean, default: true },
    enableGuestCheckout: { type: Boolean, default: true },
    enableWhatsappDelivery: { type: Boolean, default: true },
    whatsappDeliveryLabel: { type: String, default: 'Get PDF via WhatsApp' },
    defaultLanguage: { type: String, enum: ['en', 'bn'], default: 'en' },
    storeMode: { type: String, enum: ['digital', 'physical', 'hybrid'], default: 'digital' },
    bkashNumber: { type: String, default: '01841411474' },
    nagadNumber: { type: String, default: '01841411474' },
    requireTrxId: { type: Boolean, default: false },
    instantPdfOnNumberSubmit: { type: Boolean, default: false },
    checkoutNote: {
      type: String,
      default: 'Instant PDF download link unlocks in My Downloads immediately after payment confirmation.',
    },
    automatedGatewayProvider: {
      type: String,
      enum: ['sslcommerz', 'bkash_api', 'aamarpay', 'stripe', 'custom'],
      default: 'sslcommerz',
    },
    automatedGatewayLabel: {
      type: String,
      default: 'Pay Online (bKash / Nagad / Card)',
    },
    automatedGatewaySandbox: { type: Boolean, default: true },
    sslcommerzStoreId: { type: String, default: '' },
    sslcommerzStorePassword: { type: String, default: '' },
    bkashAppKey: { type: String, default: '' },
    bkashAppSecret: { type: String, default: '' },
    bkashUsername: { type: String, default: '' },
    bkashPassword: { type: String, default: '' },
    aamarpayStoreId: { type: String, default: '' },
    aamarpaySignatureKey: { type: String, default: '' },
    stripePublishableKey: { type: String, default: '' },
    stripeSecretKey: { type: String, default: '' },
    customGatewayCheckoutUrl: { type: String, default: '' },
    customGatewayApiKey: { type: String, default: '' },

    // Top Announcement Bar
    announcementText: {
      type: String,
      default: 'Instant PDF Downloads — Premium eBooks, Guides & Templates by EvoRise Media & PDFHub!',
    },
    announcementCtaText: { type: String, default: 'Browse PDFs' },
    announcementLink: { type: String, default: '/explore' },
    isAnnouncementActive: { type: Boolean, default: true },
    announcements: {
      type: [
        {
          text: { type: String, default: '' },
          ctaText: { type: String, default: 'Browse PDFs' },
          link: { type: String, default: '/explore' },
          isActive: { type: Boolean, default: true },
        },
      ],
      default: [
        {
          text: '🔥 Instant PDF Downloads — Use Code EVORISE10 for 10% OFF',
          ctaText: 'Browse PDFs',
          link: '/explore',
          isActive: true,
        },
      ],
    },

    // Dynamic Navbar Links (Editable / Add / Delete by Admin)
    navLinks: {
      type: [
        {
          label: { type: String, default: '' },
          path: { type: String, default: '/' },
          highlight: { type: String, default: 'none' }, // 'none' | 'orange' | 'amber'
        },
      ],
      default: [
        { label: 'Home', path: '/', highlight: 'none' },
        { label: 'All PDFs', path: '/explore', highlight: 'none' },
        { label: '🔥 Bundle Deals', path: '/explore?sortBy=discount', highlight: 'orange' },
        { label: '🏆 Top Rated PDFs', path: '/explore?sortBy=rating', highlight: 'amber' },
        { label: 'About', path: '/about', highlight: 'none' },
        { label: 'Contact', path: '/contact', highlight: 'none' },
      ],
    },
    navHomeText: { type: String, default: 'Home' },
    navShopText: { type: String, default: 'All PDFs' },
    navDealsText: { type: String, default: '🔥 Bundle Deals' },
    navBestSellersText: { type: String, default: '🏆 Top Rated PDFs' },
    navOrdersText: { type: String, default: '📥 My Downloads' },
    navAboutText: { type: String, default: 'About' },
    navContactText: { type: String, default: 'Contact' },
    searchPlaceholder: { type: String, default: 'Search PDF books, guides, templates...' },

    // Home Page Section Headings & Buttons
    flashSalesLabel: { type: String, default: "Today's Deals" },
    flashSalesTitle: { type: String, default: 'Flash PDF Offers' },
    flashSalesCtaText: { type: String, default: 'Browse All PDFs' },
    flashSaleCountdownEnabled: { type: Boolean, default: true },
    flashSaleEndTime: { type: String, default: '' },
    flashSaleCountdownLabel: { type: String, default: 'Ends in' },
    categoriesLabel: { type: String, default: 'PDF Categories' },
    categoriesTitle: { type: String, default: 'Browse PDF Library' },
    bestSellingLabel: { type: String, default: 'Most Popular' },
    bestSellingTitle: { type: String, default: 'Best Selling PDFs' },
    bestSellingCtaText: { type: String, default: 'View All' },
    exploreLabel: { type: String, default: 'Digital Store' },
    exploreTitle: { type: String, default: 'Explore Our PDF Collection' },
    exploreCtaText: { type: String, default: 'View All PDFs' },
    newArrivalLabel: { type: String, default: 'Newly Released' },
    newArrivalTitle: { type: String, default: 'New PDF Releases' },
    showNewArrivalSection: { type: Boolean, default: true },

    // Dynamic Custom Home Page Sections (Add / Edit / Delete by Admin)
    homeCustomSections: {
      type: [
        {
          badge: { type: String, default: 'EvoRise Ecosystem' },
          title: { type: String, default: '' },
          subtitle: { type: String, default: '' },
          body: { type: String, default: '' },
          ctaText: { type: String, default: 'Explore PDFs' },
          ctaLink: { type: String, default: '/explore' },
          imageUrl: { type: String, default: '' },
        },
      ],
      default: [
        {
          badge: 'EvoRise Media Ecosystem',
          title: 'Powered by EvoRise Media',
          subtitle: 'PDFMart & PDFHub are official concerns of EvoRise Media .',
          body: 'Every digital PDF resource, study guide, marketing blueprint, and creative template is curated and verified by our editorial and engineering teams at EvoRise Media.',
          ctaText: 'Explore All PDFs',
          ctaLink: '/explore',
          imageUrl: '',
        },
      ],
    },

    // Dynamic Service Guarantees (Add / Edit / Delete by Admin)
    serviceFeatures: {
      type: [
        {
          title: { type: String, default: '' },
          desc: { type: String, default: '' },
          icon: { type: String, default: 'zap' }, // 'zap' | 'headset' | 'shield' | 'truck' | 'file'
        },
      ],
      default: [
        {
          title: 'INSTANT PDF DELIVERY',
          desc: 'Download your purchased PDFs immediately from My Orders — zero shipping wait.',
          icon: 'zap',
        },
        {
          title: '24/7 EVORISE SUPPORT',
          desc: 'Reach us via WhatsApp (+880 1607 084155) or email anytime.',
          icon: 'headset',
        },
        {
          title: 'VERIFIED & SECURE FILES',
          desc: 'High-resolution PDFs backed by EvoRise Media.',
          icon: 'shield',
        },
      ],
    },
    service1Title: { type: String, default: 'INSTANT PDF DELIVERY' },
    service1Desc: { type: String, default: 'Download your purchased PDFs immediately from My Orders' },
    service2Title: { type: String, default: '24/7 EVORISE SUPPORT' },
    service2Desc: { type: String, default: 'WhatsApp & Email support: +880 1607 084155' },
    service3Title: { type: String, default: 'VERIFIED DIGITAL FILES' },
    service3Desc: { type: String, default: 'Curated by EvoRise Media' },

    // Footer Texts & Dynamic Links
    footerSubscribeTitle: { type: String, default: 'Subscribe' },
    footerSubscribeText: { type: String, default: 'Get exclusive PDF bundle offers & updates' },
    footerSubscribePlaceholder: { type: String, default: 'Enter your email' },
    footerSupportTitle: { type: String, default: 'Support' },
    footerAccountTitle: { type: String, default: 'Account' },
    footerQuickLinkTitle: { type: String, default: 'Quick Links' },
    footerQuickLinks: {
      type: [
        {
          label: { type: String, default: '' },
          path: { type: String, default: '/' },
        },
      ],
      default: [
        { label: 'Privacy Policy', path: '/privacy' },
        { label: 'Terms Of Use', path: '/terms' },
        { label: 'FAQ', path: '/faq' },
        { label: 'About EvoRise', path: '/about' },
        { label: 'Contact Us', path: '/contact' },
      ],
    },
    footerAppTitle: { type: String, default: 'Connect With Us' },
    footerAppSubtitle: { type: String, default: 'Scan QR or message us on WhatsApp for instant PDF help' },
    footerPlayStoreUrl: { type: String, default: 'https://evorisemedia.com' },
    footerAppStoreUrl: { type: String, default: 'https://wa.me/8801607084155' },

    // About Page Content
    aboutPageTitle: { type: String, default: 'About PDFMart & EvoRise' },
    aboutParagraph1: {
      type: String,
      default:
        'PDFMart (pdfmart.evorisemedia.com) is your dedicated digital PDF marketplace—bringing high-value eBooks, actionable marketing blueprints, academic guides, and professional templates with instant access.',
    },
    aboutParagraph2: {
      type: String,
      default:
        'PDFMart operates as a proud concern of EvoRise Media (evorisemedia.com). Both EvoRise Media and PDFHub are official concerns of our mother company, EvoRise Media—delivering trusted digital products, media, and software solutions.',
    },
    aboutHighlightBox: {
      type: String,
      default:
        'PDFMart (pdfmart.evorisemedia.com) is a concern of EvoRise Media. EvoRise Media & PDFHub operate by EvoRise Media.',
    },
    aboutImageUrl: {
      type: String,
      default: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80',
    },
    aboutStats: {
      type: [
        {
          label: { type: String, default: '' },
          desc: { type: String, default: '' },
        },
      ],
      default: [
        { label: '500+', desc: 'Curated Digital PDFs' },
        { label: '15k+', desc: 'Instant PDF Downloads' },
        { label: '100%', desc: 'Verified by EvoRise Media' },
        { label: '24/7', desc: 'WhatsApp & Email Support' },
      ],
    },
    aboutTeam: {
      type: [
        {
          name: { type: String, default: '' },
          role: { type: String, default: '' },
          img: { type: String, default: '' },
        },
      ],
      default: [
        {
          name: 'EvoRise Media',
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
    },

    // Contact Page Content
    contactCallTitle: { type: String, default: 'Call or WhatsApp Us' },
    contactCallSubtitle: { type: String, default: 'We are available 24/7 via Phone & WhatsApp (+880 1607 084155).' },
    contactWriteTitle: { type: String, default: 'Write To EvoRise Media' },
    contactWriteSubtitle: { type: String, default: 'Fill out our form or email support@evorisemedia.com for quick support.' },
    contactFormButtonText: { type: String, default: 'Send Message' },

    // Auth Pages Texts
    authLoginTitle: { type: String, default: 'Sign in to PDFMart' },
    authLoginSubtitle: { type: String, default: 'Access your purchased PDFs & instant downloads' },
    authSignupTitle: { type: String, default: 'Create your PDFMart account' },
    authSignupSubtitle: { type: String, default: 'Join PDFMart (A Concern of EvoRise Media)' },
    authForgotTitle: { type: String, default: 'Reset your password' },
    authForgotSubtitle: { type: String, default: "Enter your email address and we'll send you a password reset link." },

    // Legal & FAQ Pages Content
    privacyPolicyContent: {
      type: String,
      default:
        'PDFMart (pdfmart.evorisemedia.com), a concern of EvoRise Media by EvoRise Media, respects your privacy. Your account and purchase details are encrypted via Firebase Authentication and used solely to deliver your digital PDF products and customer support.',
    },
    termsOfUseContent: {
      type: String,
      default:
        'All digital PDF files sold on PDFMart (pdfmart.evorisemedia.com) are licensed for personal or single-buyer use unless explicitly marked with commercial rights. Unauthorized redistribution is prohibited. Operated by EvoRise Media & PDFHub .',
    },
    faqContent: {
      type: String,
      default:
        'Q: How do I download my PDF after purchase?\nA: Go to My Downloads (/orders) right after checkout—your PDF download button appears there.\n\nQ: Who operates PDFMart?\nA: PDFMart (pdfmart.evorisemedia.com) is a concern of EvoRise Media. Both EvoRise Media and PDFHub are concerns of mother company EvoRise Media.\n\nQ: How can I contact support?\nA: Call or WhatsApp +880 1607 084155 or email support@evorisemedia.com.',
    },

    // Facebook / Meta Ads & Pixel Configuration
    facebookPixelId: { type: String, default: '' },
    facebookAccessToken: { type: String, default: '' },
    facebookTestEventCode: { type: String, default: '' },
    facebookDomainVerification: { type: String, default: '' },
    isFacebookPixelActive: { type: Boolean, default: false },

    // Google Ads, GA4 & GTM Configuration
    googleTagId: { type: String, default: '' },
    googleAdsConversionId: { type: String, default: '' },
    googleAdsConversionLabel: { type: String, default: '' },
    googleTagManagerId: { type: String, default: '' },
    googleSiteVerification: { type: String, default: '' },
    isGoogleTagActive: { type: Boolean, default: false },

    // Custom Header & Body Scripts
    customHeaderScript: { type: String, default: '' },
    customBodyScript: { type: String, default: '' },

    // Social Links (from evorisemedia.com)
    socialFacebook: { type: String, default: 'https://www.facebook.com/EvoRiseMedia' },
    socialTwitter: { type: String, default: 'https://evorisemedia.com' },
    socialInstagram: { type: String, default: 'https://www.instagram.com/evorise.solutions' },
    socialYoutube: { type: String, default: 'https://youtube.com/@evorisemarketingagency' },
    socialLinkedin: { type: String, default: 'https://evorisemedia.com' },

    // Email Engine & SMTP Configuration (Admin Only — never exposed in public settings)
    emailEnabled: { type: Boolean, default: true },
    smtpHost: { type: String, default: 'smtp.gmail.com' },
    smtpPort: { type: Number, default: 465 },
    smtpSecure: { type: Boolean, default: true },
    smtpUser: { type: String, default: '' },
    smtpPass: { type: String, default: '' },
    // HTTPS Email Relays (bypass Render Free Tier outbound SMTP port 465/587 blocks)
    emailWebhookUrl: { type: String, default: '' },
    emailWebhookSecret: { type: String, default: '' },
    brevoApiKey: { type: String, default: '' },
    resendApiKey: { type: String, default: '' },
    emailFromName: { type: String, default: 'PDFMart' },
    emailReplyTo: { type: String, default: 'support@evorisemedia.com' },
    autoEmailOnVerify: { type: Boolean, default: true },
    autoEmailOnOrderPlaced: { type: Boolean, default: false },
    autoEmailAdminOnOrder: { type: Boolean, default: true },
    adminNotificationEmail: { type: String, default: '' },
    emailTemplates: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({
        orderVerified: {
          subject: 'Your Payment is Verified! Download Your {{storeName}} Order #{{orderId}}',
          headlinePrimary: 'Payment Verified &',
          headlineSecondary: 'Your Files Are Ready!',
          heroBannerUrl: '',
          bodyText:
            'Hi {{customerName}}, thank you for shopping with {{storeName}}! Your payment for order #{{orderId}} ({{totalPrice}}) has been verified. Use the secure buttons below to download your digital products or open your permanent Order Portal anytime.',
          highlightTitle: 'YOUR ORDER',
          highlightSubtitle: 'Instant Access',
          ctaText: 'OPEN MY ORDER PORTAL',
          ctaUrl: '{{portalUrl}}',
          footerNote: 'Thank you for choosing {{storeName}} — A Concern of EvoRise Media.',
          outerBg: '#213049',
          headerBg: '#1c283d',
          bodyBg: '#f4ece7',
          primaryColor: '#FF564E',
          accentColor: '#008c7c',
          highlightBg: '#F4C456',
        },
        orderPlaced: {
          subject: 'Order Received #{{orderId}} — {{storeName}}',
          headlinePrimary: 'Thank You For',
          headlineSecondary: 'Your Order!',
          heroBannerUrl: '',
          bodyText:
            'Hi {{customerName}}, we received your order #{{orderId}} for {{totalPrice}}. Our team is verifying your payment ({{paymentMethod}}). As soon as it is confirmed, your downloads unlock automatically in your Order Portal and we will send your instant delivery email.',
          highlightTitle: 'ORDER RECEIVED',
          highlightSubtitle: 'Verification Pending',
          ctaText: 'TRACK MY ORDER',
          ctaUrl: '{{portalUrl}}',
          footerNote: 'Questions? Reply to this email or contact {{storeName}} support.',
          outerBg: '#213049',
          headerBg: '#1c283d',
          bodyBg: '#f4ece7',
          primaryColor: '#FF564E',
          accentColor: '#008c7c',
          highlightBg: '#F4C456',
        },
        newProduct: {
          subject: 'New Release: {{productName}} is now live on {{storeName}}!',
          headlinePrimary: 'Fresh Drop on',
          headlineSecondary: '{{storeName}}!',
          heroBannerUrl: '',
          bodyText:
            'Hi {{customerName}}, we just added a brand-new release to our library! Check out {{productName}} today and grab it with instant access right after checkout.',
          highlightTitle: 'NEW RELEASE',
          highlightSubtitle: 'SPECIAL LAUNCH',
          ctaText: 'VIEW & GET IT NOW',
          ctaUrl: '{{productUrl}}',
          footerNote: 'You are receiving this email because you ordered from or subscribed to {{storeName}}.',
          outerBg: '#213049',
          headerBg: '#1c283d',
          bodyBg: '#f4ece7',
          primaryColor: '#FF564E',
          accentColor: '#008c7c',
          highlightBg: '#F4C456',
        },
        customPromo: {
          subject: 'Special Offer Inside — Save Big at {{storeName}}!',
          headlinePrimary: 'Exclusive Offer',
          headlineSecondary: 'Just For You!',
          heroBannerUrl: '',
          bodyText:
            'Hi {{customerName}}, enjoy a limited-time offer across our best-selling PDF guides, eBooks, and resources at {{storeName}}. Use the code below during checkout before it expires!',
          highlightTitle: 'LIMITED OFFER',
          highlightSubtitle: 'Use Code: {{couponCode}}',
          ctaText: 'SHOP OFFER NOW',
          ctaUrl: 'https://pdfmart.evorisemedia.com/explore',
          footerNote: 'You are receiving this email because you ordered from or subscribed to {{storeName}}.',
          outerBg: '#213049',
          headerBg: '#1c283d',
          bodyBg: '#f4ece7',
          primaryColor: '#FF564E',
          accentColor: '#008c7c',
          highlightBg: '#F4C456',
        },
      }),
    },
  },
  { timestamps: true }
);

const SiteSetting = mongoose.model('SiteSetting', siteSettingSchema);

export default SiteSetting;
