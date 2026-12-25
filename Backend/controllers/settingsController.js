import SiteSetting from '../models/SiteSetting.js';

const getOrCreateSettings = async () => {
  let settings = await SiteSetting.findOne();
  if (!settings) {
    settings = await SiteSetting.create({});
  }
  return settings;
};

const PUBLIC_CMS_FIELDS = [
  // General Store Identity & Branding
  'storeName',
  'storeDomain',
  'storeLogoUrl',
  'storeFaviconUrl',
  'concernBadgeText',
  'developerName',
  'copyrightText',
  'storeTagline',
  'storeEmail',
  'storePhone',
  'storeWhatsapp',
  'storeAddress',
  // Currency & Shipping
  'currencySymbol',
  'freeShippingThreshold',
  'standardShippingFee',
  // Payment Methods & Checkout
  'paymentMode',
  'enableCOD',
  'enableBkash',
  'enableNagad',
  'enableCard',
  'enableReviews',
  'enableGuestCheckout',
  'enableWhatsappDelivery',
  'whatsappDeliveryLabel',
  'defaultLanguage',
  'storeMode',
  'bkashNumber',
  'nagadNumber',
  'requireTrxId',
  'instantPdfOnNumberSubmit',
  'checkoutNote',
  'automatedGatewayProvider',
  'automatedGatewayLabel',
  'automatedGatewaySandbox',
  'stripePublishableKey',
  // Announcement Bar
  'announcementText',
  'announcementCtaText',
  'announcementLink',
  'isAnnouncementActive',
  'announcements',
  // Navbar
  'navLinks',
  'navHomeText',
  'navShopText',
  'navDealsText',
  'navBestSellersText',
  'navOrdersText',
  'navAboutText',
  'navContactText',
  'searchPlaceholder',
  // Home Sections
  'flashSalesLabel',
  'flashSalesTitle',
  'flashSalesCtaText',
  'flashSaleCountdownEnabled',
  'flashSaleEndTime',
  'flashSaleCountdownLabel',
  'categoriesLabel',
  'categoriesTitle',
  'bestSellingLabel',
  'bestSellingTitle',
  'bestSellingCtaText',
  'exploreLabel',
  'exploreTitle',
  'exploreCtaText',
  'newArrivalLabel',
  'newArrivalTitle',
  'showNewArrivalSection',
  'homeCustomSections',
  // Service Guarantees
  'serviceFeatures',
  'service1Title',
  'service1Desc',
  'service2Title',
  'service2Desc',
  'service3Title',
  'service3Desc',
  // Footer
  'footerSubscribeTitle',
  'footerSubscribeText',
  'footerSubscribePlaceholder',
  'footerSupportTitle',
  'footerAccountTitle',
  'footerQuickLinkTitle',
  'footerQuickLinks',
  'footerAppTitle',
  'footerAppSubtitle',
  'footerPlayStoreUrl',
  'footerAppStoreUrl',
  // About Page
  'aboutPageTitle',
  'aboutParagraph1',
  'aboutParagraph2',
  'aboutHighlightBox',
  'aboutImageUrl',
  'aboutStats',
  'aboutTeam',
  // Contact Page
  'contactCallTitle',
  'contactCallSubtitle',
  'contactWriteTitle',
  'contactWriteSubtitle',
  'contactFormButtonText',
  // Auth Pages
  'authLoginTitle',
  'authLoginSubtitle',
  'authSignupTitle',
  'authSignupSubtitle',
  'authForgotTitle',
  'authForgotSubtitle',
  // Legal & FAQ
  'privacyPolicyContent',
  'termsOfUseContent',
  'faqContent',
  // Verification & Scripts
  'facebookDomainVerification',
  'isFacebookPixelActive',
  'googleSiteVerification',
  'isGoogleTagActive',
  'customHeaderScript',
  'customBodyScript',
  // Social Links
  'socialFacebook',
  'socialTwitter',
  'socialInstagram',
  'socialYoutube',
  'socialLinkedin',
];

const ADMIN_ONLY_FIELDS = [
  'facebookPixelId',
  'facebookAccessToken',
  'facebookTestEventCode',
  'googleTagId',
  'googleAdsConversionId',
  'googleAdsConversionLabel',
  'googleTagManagerId',
  'sslcommerzStoreId',
  'sslcommerzStorePassword',
  'bkashAppKey',
  'bkashAppSecret',
  'bkashUsername',
  'bkashPassword',
  'aamarpayStoreId',
  'aamarpaySignatureKey',
  'stripeSecretKey',
  'customGatewayCheckoutUrl',
  'customGatewayApiKey',
];

// @desc    Get public site settings (includes all CMS texts & public pixel IDs, hides secrets)
// @route   GET /api/settings
// @access  Public
export const getPublicSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const publicSettings = {};

    PUBLIC_CMS_FIELDS.forEach((field) => {
      publicSettings[field] = settings[field];
    });

    // Gate public marketing IDs by active flags
    publicSettings.facebookPixelId = settings.isFacebookPixelActive ? settings.facebookPixelId : '';
    publicSettings.googleTagId = settings.isGoogleTagActive ? settings.googleTagId : '';
    publicSettings.googleAdsConversionId = settings.isGoogleTagActive ? settings.googleAdsConversionId : '';
    publicSettings.googleAdsConversionLabel = settings.isGoogleTagActive ? settings.googleAdsConversionLabel : '';
    publicSettings.googleTagManagerId = settings.isGoogleTagActive ? settings.googleTagManagerId : '';

    res.json({
      success: true,
      settings: publicSettings,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to fetch settings' });
  }
};

// @desc    Get all settings for Admin (includes secrets)
// @route   GET /api/admin/settings
// @access  Private/Admin
export const getAdminSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({
      success: true,
      settings,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to fetch admin settings' });
  }
};

// @desc    Update site settings
// @route   PUT /api/admin/settings
// @access  Private/Admin
export const updateSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const allowedFields = [...PUBLIC_CMS_FIELDS, ...ADMIN_ONLY_FIELDS];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        settings[field] = req.body[field];
      }
    });

    await settings.save();

    res.json({
      success: true,
      message: 'Settings updated successfully',
      settings,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update settings' });
  }
};
