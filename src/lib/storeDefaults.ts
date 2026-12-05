import {
  DEFAULT_CURRENCY_CONFIG,
  type ActiveFestivalTheme,
  type AuthSecurityConfig,
  type BannerBlock,
  type FestivalRuntimeInfo,
  type FestivalThemeKey,
  type GatewaySetting,
  type HomepageContent,
  type MenuItemConfig,
  type StoreSettings,
} from '@/lib/storeTypes';

export const DEFAULT_MENU_ITEMS: MenuItemConfig[] = [
  {id: 'menu-home', label: 'Home', linkType: 'home', enabled: true},
  {id: 'menu-all', label: 'All Categories', linkType: 'category', categorySlug: 'all', enabled: true},
  {id: 'menu-rudraksha', label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha', enabled: true},
  {id: 'menu-brass', label: 'Brass Idols', linkType: 'category', categorySlug: 'brass-idols', enabled: true},
  {id: 'menu-malas', label: 'Sacred Malas', linkType: 'category', categorySlug: 'sacred-malas', enabled: true},
  {id: 'menu-shivling', label: 'Shivlings', linkType: 'category', categorySlug: 'shivlings-yantras', enabled: true},
  {id: 'menu-track', label: 'Track Order', linkType: 'track', enabled: true},
  {id: 'menu-about', label: 'About Us', linkType: 'about', enabled: true},
  {id: 'menu-contact', label: 'Contact Us', linkType: 'contact', enabled: true},
  {id: 'menu-admin', label: 'Admin', linkType: 'admin', enabled: true},
];

export const DEFAULT_GATEWAYS: GatewaySetting[] = [
  {
    id: 'razorpay',
    name: 'Razorpay',
    subtitle: 'UPI, Credit/Debit Cards, NetBanking & Wallets',
    enabled: true,
    publicKeyOrMerchantId: '',
    mode: 'test',
  },
  {
    id: 'cashfree',
    name: 'Cashfree Payments',
    subtitle: 'Instant UPI & RuPay Checkout',
    enabled: true,
    publicKeyOrMerchantId: '',
    mode: 'test',
  },
  {
    id: 'phonepe',
    name: 'PhonePe Switch / UPI',
    subtitle: 'Zero-fee UPI QR & Intent',
    enabled: true,
    publicKeyOrMerchantId: '',
    mode: 'test',
  },
  {
    id: 'paytm',
    name: 'Paytm Payment Gateway',
    subtitle: 'Paytm Wallet, UPI & Cards',
    enabled: false,
    publicKeyOrMerchantId: '',
    mode: 'test',
  },
  {
    id: 'payu',
    name: 'PayU India',
    subtitle: 'Cards, EMI & NetBanking',
    enabled: false,
    publicKeyOrMerchantId: '',
    mode: 'test',
  },
  {
    id: 'instamojo',
    name: 'Instamojo',
    subtitle: 'Quick Indian Checkout Links',
    enabled: false,
    publicKeyOrMerchantId: '',
    mode: 'test',
  },
  {
    id: 'upi_direct',
    name: 'Direct UPI (GPay / BHIM / PhonePe)',
    subtitle: 'Pay directly via UPI ID',
    enabled: true,
    publicKeyOrMerchantId: 'petalscrystal@upi',
    mode: 'live',
  },
  {
    id: 'cod',
    name: 'Cash on Delivery (COD)',
    subtitle: 'Pay in cash upon delivery (₹99 handling fee)',
    enabled: true,
    publicKeyOrMerchantId: '',
    mode: 'live',
    isCod: true,
  },
];

export const DEFAULT_AUTH_CONFIG: AuthSecurityConfig = {
  googleLoginEnabled: true,
  microsoftLoginEnabled: true,
  lovableLoginEnabled: true,
  oidcLoginEnabled: false,
  allowAdminSso: true,
  allowedAdminEmails: [],
  authenticatorAppEnabled: true,
  requireAuthenticatorForAdmin: false,
  otpTemplate: {
    subject: 'Your Petals Crystal Store Verification Code',
    heading: 'Sacred Account Verification',
    introText: 'Use the verification code below to confirm your identity.',
    footerText: 'Petals Crystal Store · Varanasi & Pan-India',
    accentColor: '#B58938',
    expiryMinutes: 10,
  },
};

export function makeDefaultCategoryBanners(
  name: string,
  leftImg: string,
  rightImg: string,
  fullImg: string,
): {splitLeftBanner: BannerBlock; splitRightBanner: BannerBlock; fullBanner: BannerBlock} {
  return {
    splitLeftBanner: {
      eyebrow: `${name} Showcase`,
      title: `Handcrafted ${name} Series`,
      subtitle: `Lab-verified authenticity and traditional craft in every ${name} piece.`,
      ctaLabel: `Explore ${name}`,
      targetCategory: name,
      imageUrl: leftImg,
    },
    splitRightBanner: {
      eyebrow: 'Complimentary Prepaid Gift',
      title: 'Free 5 Mukhi Nepali Rudraksha',
      subtitle: 'Automatically added on prepaid orders across all sacred categories.',
      ctaLabel: `Shop ${name}`,
      targetCategory: name,
      imageUrl: rightImg,
    },
    fullBanner: {
      eyebrow: `${name} Sanctum Feature`,
      title: `Bring Home Authentic ${name} for Daily Sadhana`,
      subtitle: 'Individually inspected and shipped in archival cushioned packaging across India.',
      ctaLabel: `Browse ${name}`,
      targetCategory: name,
      imageUrl: fullImg,
    },
  };
}

export const DEFAULT_HOMEPAGE_CONTENT: HomepageContent = {
  festivalBackdrop: {mode: 'auto'},
  pageCountdown: {
    enabled: true,
    label: 'Sacred Sanctum & Free 5 Mukhi Prepaid Gift Offer Ends In',
    endsAt: '2026-12-31T23:59:00Z',
    pages: ['home', 'category', 'product', 'cart', 'track', 'about', 'contact', 'policies'],
  },
  summerBanner: {
    enabled: true,
    eyebrow: 'Summer Sanctum Edit · Grishma Season',
    title: 'Keep Your Daily Sadhana Serene & Cool This Summer',
    subtitle:
      'Hand-selected Nepali Rudraksha beads, cooling Sphatik Shivlings, and breathable wooden malas crafted for summer meditation and daily temple worship.',
    ctaLabel: 'Explore Summer Collection',
    targetCategory: 'All',
    imageUrl: '/images/banner_summer_sanctum_1796473100604.jpg',
  },
  allSplitLeftBanner: {
    eyebrow: 'Rare Himalayan Batch',
    title: 'Lab-Certified Nepal Rudraksha Beads',
    subtitle: 'Hand-selected Nirakar, 5 Mukhi & Panchdhatu pendants with X-ray certificates.',
    ctaLabel: 'Shop Rudraksha',
    targetCategory: 'Rudraksha',
    imageUrl: '/images/banner_rudraksha_japa_1796473734777.jpg',
  },
  allSplitRightBanner: {
    eyebrow: 'Kumbakonam Foundry',
    title: 'Heirloom Chola Lost-Wax Brass Idols',
    subtitle: 'Master-cast temple murtis and antique brass deepams crafted for home altars.',
    ctaLabel: 'Shop Brass Idols',
    targetCategory: 'Brass Idols',
    imageUrl: '/images/banner_temple_brass_1796473734125.jpg',
  },
  categories: [
    {
      id: 'cat-rudraksha',
      name: 'Rudraksha',
      slug: 'rudraksha',
      subtitle: 'Rare Nirakar & 1–14 Mukhi Nepal beads',
      imageUrl: '/images/product_nirakar_rudraksha_1796471959626.jpg',
      showOnHome: true,
      ...makeDefaultCategoryBanners(
        'Rudraksha',
        '/images/product_nirakar_rudraksha_1796471959626.jpg',
        '/images/product_five_mukhi_rudraksha_1796471960860.jpg',
        '/images/banner_rudraksha_japa_1796473734777.jpg',
      ),
    },
    {
      id: 'cat-brass',
      name: 'Brass Idols',
      slug: 'brass-idols',
      subtitle: 'Kumbakonam lost-wax Chola murtis',
      imageUrl: '/images/product_brass_ganesha_1796471961255.jpg',
      showOnHome: true,
      ...makeDefaultCategoryBanners(
        'Brass Idols',
        '/images/product_brass_ganesha_1796471961255.jpg',
        '/images/banner_temple_brass_1796473734125.jpg',
        '/images/banner_temple_brass_1796473734125.jpg',
      ),
    },
    {
      id: 'cat-malas',
      name: 'Sacred Malas',
      slug: 'sacred-malas',
      subtitle: '108-bead Karungali & meditation rosaries',
      imageUrl: '/images/product_karungali_mala_1796471962038.jpg',
      showOnHome: true,
      ...makeDefaultCategoryBanners(
        'Sacred Malas',
        '/images/product_karungali_mala_1796471962038.jpg',
        '/images/banner_rudraksha_japa_1796473734777.jpg',
        '/images/banner_summer_sanctum_1796473100604.jpg',
      ),
    },
    {
      id: 'cat-shivling',
      name: 'Shivlings & Yantras',
      slug: 'shivlings-yantras',
      subtitle: 'Pure Quartz Sphatik & energized altars',
      imageUrl: '/images/product_sphatik_shivling_1796471963545.jpg',
      showOnHome: true,
      ...makeDefaultCategoryBanners(
        'Shivlings & Yantras',
        '/images/product_sphatik_shivling_1796471963545.jpg',
        '/images/banner_sphatik_puja_1796473734080.jpg',
        '/images/banner_sphatik_puja_1796473734080.jpg',
      ),
    },
  ],
  storyBanner: {
    eyebrow: 'Our Sacred Lineage · Kashi & Kumbakonam',
    title: 'Preserving Authentic Temple Craft & Himalayan Rudraksha Purity',
    body: 'Every bead and idol in our sanctum is hand-selected directly from Himalayan growers in Nepal and traditional lost-wax bronze foundries in Kumbakonam—never mass-cast or chemically dyed.',
    secondaryBody:
      'Before dispatch, each Rudraksha passes independent X-ray verification for natural internal locules and can be energized with Vedic Sankalp Puja in your family Gotra.',
    founderNote: '— Petals Crystal Store Curators, Varanasi',
    imageUrl: '/images/banner_heritage_story_1796473100165.jpg',
  },
  testimonials: [
    {
      id: 'test-1',
      customerName: 'Dr. Arvind Deshmukh',
      locationRole: 'Pune, Maharashtra',
      productPurchased: 'Nirakar (Zero) Mukhi Rudraksha',
      quote:
        'The lab X-ray certificate matched the bead dimensions to the millimeter. Wearing it during morning dhyana brings remarkable stillness.',
    },
    {
      id: 'test-2',
      customerName: 'Lakshmi Narayanan',
      locationRole: 'Chennai, Tamil Nadu',
      productPurchased: 'Chola Heritage Brass Ganesha',
      quote:
        'Genuine heavy Kumbakonam solid brass casting with crisp crown and lotus petal work. Arrived double-boxed with zero scratches.',
    },
    {
      id: 'test-3',
      customerName: 'Siddharth Verma',
      locationRole: 'Bengaluru, Karnataka',
      productPurchased: 'Pure Crystal Sphatik Shivling',
      quote:
        'Naturally cool Himalayan quartz with subtle mineral veils—immediately distinguishable from glass. The brass yoni base fits snugly.',
    },
  ],
  googleReviews: {
    enabled: true,
    businessName: 'Petals Crystal Store',
    rating: 4.9,
    totalReviews: 418,
    googleProfileUrl: 'https://google.com',
    reviews: [
      {
        id: 'gr-1',
        reviewerName: 'Raghavendra Kulkarni',
        rating: 5,
        relativeTime: '2 weeks ago',
        reviewText:
          'Ordered the Nirakar Rudraksha with Temple Prana-Pratishtha. Arrived on time via Shiprocket with lab certificate and complimentary 5 Mukhi bead.',
        verifiedPurchase: 'Nirakar (Zero) Mukhi Rudraksha',
      },
      {
        id: 'gr-2',
        reviewerName: 'Meenakshi Iyer',
        rating: 5,
        relativeTime: '1 month ago',
        reviewText:
          'Museum-quality Chola brass murti. Heavy weight, warm temple patina, and responsive WhatsApp & email updates.',
        verifiedPurchase: 'Chola Heritage Antique Brass Ganesha Idol',
      },
      {
        id: 'gr-3',
        reviewerName: 'Pranav Joshi',
        rating: 5,
        relativeTime: '1 month ago',
        reviewText:
          'Authentic unpolished Karungali 108-bead mala. No black dye rub-off at all, pure natural ebony wood.',
        verifiedPurchase: 'Authentic Karungali Malai (108 Beads)',
      },
    ],
  },
};

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Petals Crystal Store',
  brandLogoUrl: '',
  reviewsEnabled: true,
  currency: DEFAULT_CURRENCY_CONFIG,
  gateways: DEFAULT_GATEWAYS,
  shiprocket: {
    enabled: true,
    pickupLocation: 'Primary',
    originPinCode: '221001',
    defaultWeightKg: 0.35,
  },
  email: {
    enabled: true,
    fromName: 'Petals Crystal Store',
    fromEmail: 'orders@petalscrystalstore.in',
    smtpHost: '',
    smtpPort: 587,
    smtpUser: '',
    sendOrderConfirmation: true,
    sendDispatchAlert: true,
  },
  auth: DEFAULT_AUTH_CONFIG,
  homepage: DEFAULT_HOMEPAGE_CONTENT,
  menu: DEFAULT_MENU_ITEMS,
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function computeFestivalRuntime(mode: FestivalThemeKey = 'auto'): FestivalRuntimeInfo {
  const now = new Date();
  const month = now.getMonth() + 1;
  const serverMonthName = MONTH_NAMES[month - 1] ?? 'December';

  let activeTheme: ActiveFestivalTheme;
  if (mode !== 'auto') {
    activeTheme = mode;
  } else if (month === 12) {
    activeTheme = 'christmas';
  } else if (month === 10 || month === 11) {
    activeTheme = 'diwali';
  } else if (month === 3) {
    activeTheme = 'holi';
  } else if (month === 2) {
    activeTheme = 'shivaratri';
  } else if (month === 9) {
    activeTheme = 'navratri';
  } else if (month >= 4 && month <= 6) {
    activeTheme = 'summer';
  } else {
    activeTheme = 'off';
  }

  const meta: Record<ActiveFestivalTheme, {title: string; subtitle: string}> = {
    christmas: {
      title: 'Winter Sanctum Blessings',
      subtitle: 'Sacred gifting season — complimentary 5 Mukhi Rudraksha on prepaid orders.',
    },
    diwali: {
      title: 'Deepavali Sanctum Utsav',
      subtitle: 'Illuminate your home altar with Chola brass deepams and certified Rudraksha.',
    },
    holi: {
      title: 'Vasant & Holi Sanctum Edit',
      subtitle: 'Celebrate renewal with pure natural woods and Himalayan Rudraksha.',
    },
    navratri: {
      title: 'Navratri Sadhana Collection',
      subtitle: 'Energized altar relics and japa malas for nine auspicious nights.',
    },
    shivaratri: {
      title: 'Maha Shivaratri Rudraksha Batch',
      subtitle: 'Rare Nirakar & Nepali Rudraksha beads consecrated in Kashi.',
    },
    summer: {
      title: 'Grishma Cooling Sanctum',
      subtitle: 'Pure Sphatik crystal and breathable wooden malas for serene summer sadhana.',
    },
    off: {
      title: 'Sacred Sanctum',
      subtitle: 'Authentic Himalayan Rudraksha and Kumbakonam brass craftsmanship.',
    },
  };

  return {
    serverMonth: month,
    serverMonthName,
    activeTheme,
    festivalTitle: meta[activeTheme].title,
    festivalSubtitle: meta[activeTheme].subtitle,
  };
}