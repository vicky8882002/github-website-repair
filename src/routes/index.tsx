import {useCallback, useEffect, useState} from 'react';
import {supabase} from '@/integrations/supabase/client';
import {createFileRoute} from '@tanstack/react-router';
import {AboutUsPage} from '@/components/store/AboutUsPage';
import {AdminPanel} from '@/components/store/AdminPanel';
import {CartCheckoutPage, type PublicGatewayOption} from '@/components/store/CartCheckoutPage';
import {CartDrawer} from '@/components/store/CartDrawer';
import {CategoryPage} from '@/components/store/CategoryPage';
import {ContactUsPage} from '@/components/store/ContactUsPage';
import {CountdownTimer} from '@/components/store/CountdownTimer';
import {CustomerAccountPage} from '@/components/store/CustomerAccountPage';
import {FestivalBackdrop} from '@/components/store/FestivalBackdrop';
import {Navbar, type ActiveRoute} from '@/components/store/Navbar';
import {PoliciesPage} from '@/components/store/PoliciesPage';
import {ProductDetailView} from '@/components/store/ProductDetailView';
import {StorefrontHome} from '@/components/store/StorefrontHome';
import {TrackOrderPage} from '@/components/store/TrackOrderPage';
import {
  DEFAULT_HOMEPAGE_CONTENT,
  DEFAULT_MENU_ITEMS,
  computeFestivalRuntime,
} from '@/lib/storeDefaults';
import {
  DEFAULT_CURRENCY_CONFIG,
  type CartItem,
  type CurrencyCode,
  type CustomerProfile,
  type FestivalRuntimeInfo,
  type HomepageContent,
  type MenuItemConfig,
  type Product,
} from '@/lib/storeTypes';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      {title: 'Petals Crystal Store — Sacred Rudraksha & Heritage Brass Artifacts'},
      {
        name: 'description',
        content:
          'Handcrafted spiritual brass idols, lab-certified Nepali Rudraksha beads including Nirakar Zero Mukhi Rudraksha, and sacred temple artifacts.',
      },
      {
        property: 'og:title',
        content: 'Petals Crystal Store — Sacred Rudraksha & Heritage Brass Artifacts',
      },
      {
        property: 'og:description',
        content:
          'Handcrafted spiritual brass idols, lab-certified Nepali Rudraksha beads, and sacred temple artifacts.',
      },
      {property: 'og:type', content: 'website'},
      {name: 'twitter:card', content: 'summary_large_image'},
    ],
  }),
  component: PetalsStoreApp,
});

function PetalsStoreApp() {
  const [route, setRoute] = useState<ActiveRoute>({page: 'home'});
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [storeName, setStoreName] = useState('Petals Crystal Store');
  const [brandLogoUrl, setBrandLogoUrl] = useState('');
  const [supportEmail, setSupportEmail] = useState('orders@petalscrystalstore.in');
  const [reviewsEnabled, setReviewsEnabled] = useState(true);
  const [homepage, setHomepage] = useState<HomepageContent>(DEFAULT_HOMEPAGE_CONTENT);
  const [menuItems, setMenuItems] = useState<MenuItemConfig[]>(DEFAULT_MENU_ITEMS);
  const [festival, setFestival] = useState<FestivalRuntimeInfo>(() => computeFestivalRuntime('auto'));
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [currencyRates, setCurrencyRates] = useState<Record<CurrencyCode, number>>(
    DEFAULT_CURRENCY_CONFIG.rates,
  );
  const [enabledCurrencies, setEnabledCurrencies] = useState<CurrencyCode[]>([
    'INR',
    'USD',
    'EUR',
    'GBP',
  ]);
  const [gateways, setGateways] = useState<PublicGatewayOption[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);

  useEffect(() => {
    const refreshIdentity = async () => {
      const {data: {user}} = await supabase.auth.getUser();
      setCustomerProfile(user ? {id: user.id, name: String(user.user_metadata['name'] ?? user.email?.split('@')[0] ?? 'Devotee'), email: user.email ?? '', phone: '', createdAt: user.created_at} : null);
    };
    void refreshIdentity();
    window.addEventListener('petals-auth-change', refreshIdentity);
    return () => window.removeEventListener('petals-auth-change', refreshIdentity);
  }, []);

  // Hydrate persisted cart & currency on client only
  useEffect(() => {
    try {
      const savedCart = window.localStorage.getItem('petals_cart');
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as CartItem[];
        if (Array.isArray(parsed)) setCart(parsed);
      }
      const savedCurr = window.localStorage.getItem('petals_currency') as CurrencyCode | null;
      if (savedCurr && ['INR', 'USD', 'EUR', 'GBP'].includes(savedCurr)) {
        setCurrency(savedCurr);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('petals_cart', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const handleCurrencyChange = (next: CurrencyCode) => {
    setCurrency(next);
    try {
      window.localStorage.setItem('petals_currency', next);
    } catch {
      // ignore
    }
  };

  const loadStorefront = useCallback(async () => {
    try {
      const [prodRes, cfgRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/storefront/config'),
      ]);
      if (prodRes.ok) {
        const data = (await prodRes.json()) as {products?: Product[]};
        if (Array.isArray(data.products)) setProducts(data.products);
      }
      if (cfgRes.ok) {
        const cfg = (await cfgRes.json()) as {
          storeName?: string;
          brandLogoUrl?: string;
          reviewsEnabled?: boolean;
          currency?: typeof DEFAULT_CURRENCY_CONFIG;
          gateways?: PublicGatewayOption[];
          homepage?: HomepageContent;
          menu?: MenuItemConfig[];
          festival?: FestivalRuntimeInfo;
        };
        if (cfg.storeName) {
          setStoreName(cfg.storeName);
          if (typeof document !== 'undefined') {
            document.title = `${cfg.storeName} — Sacred Rudraksha & Heritage Brass Artifacts`;
          }
        }
        if (typeof cfg.brandLogoUrl === 'string') setBrandLogoUrl(cfg.brandLogoUrl);
        if (typeof cfg.reviewsEnabled === 'boolean') setReviewsEnabled(cfg.reviewsEnabled);
        if (cfg.currency?.defaultCurrency && !window.localStorage.getItem('petals_currency')) {
          setCurrency(cfg.currency.defaultCurrency);
        }
        if (cfg.currency?.rates) setCurrencyRates(cfg.currency.rates);
        if (cfg.currency?.enabledCurrencies) setEnabledCurrencies(cfg.currency.enabledCurrencies);
        if (Array.isArray(cfg.gateways)) setGateways(cfg.gateways);
        if (cfg.homepage) setHomepage(cfg.homepage);
        if (Array.isArray(cfg.menu) && cfg.menu.length > 0) setMenuItems(cfg.menu);
        if (cfg.festival) setFestival(cfg.festival);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStorefront();
  }, [loadStorefront]);

  const navigateTo = (nextRoute: ActiveRoute) => {
    setRoute(nextRoute);
    if (typeof window !== 'undefined') window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openCategory = (slugOrName: string) => {
    const lower = slugOrName.toLowerCase();
    const match = homepage.categories.find(
      (c) => c.slug.toLowerCase() === lower || c.name.toLowerCase() === lower,
    );
    navigateTo({page: 'category', slug: lower === 'all' ? 'all' : (match?.slug ?? lower)});
  };

  const openProductBySlug = (slug: string) => {
    navigateTo({page: 'product', slug});
  };

  const addToCart = (product: Product, variantId?: string, quantity = 1) => {
    const chosenVariant = variantId || product.variants[0]?.id || 'default';
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === product.id && item.variantId === chosenVariant,
      );
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx ? {...item, quantity: Math.min(20, item.quantity + quantity)} : item,
        );
      }
      return [...prev, {productId: product.id, variantId: chosenVariant, quantity}];
    });
    setCartOpen(true);
  };

  const updateCartQty = (productId: string, variantId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.variantId === variantId
            ? {...item, quantity: item.quantity + delta}
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeCartItem = (productId: string, variantId: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variantId === variantId)),
    );
  };

  const selectedProduct =
    route.page === 'product'
      ? (products.find((p) => p.slug === route.slug || p.id === route.slug) ?? products[0] ?? null)
      : null;

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const pageCountdown = homepage.pageCountdown;
  const showGlobalCountdown =
    Boolean(pageCountdown?.enabled && pageCountdown.endsAt) &&
    route.page !== 'admin' &&
    route.page !== 'account' &&
    (pageCountdown?.pages ?? []).includes(route.page as never);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1F1A16] relative overflow-x-clip">
      <FestivalBackdrop theme={festival.activeTheme} />

      <Navbar
        activeRoute={route}
        menuItems={menuItems}
        products={products}
        storeName={storeName}
        brandLogoUrl={brandLogoUrl}
        cartCount={cartCount}
        currency={currency}
        enabledCurrencies={enabledCurrencies}
        rates={currencyRates}
        festival={festival}
        {...(customerProfile?.name ? {customerName: customerProfile.name} : {})}
        onSelectProduct={openProductBySlug}
        onChangeCurrency={handleCurrencyChange}
        onNavigate={navigateTo}
        onOpenCart={() => setCartOpen(true)}
      />

      {showGlobalCountdown && pageCountdown && (
        <div className="bg-[#1F1A16] text-[#F6E9D3] py-2 px-4 text-center border-b border-[#3A3026]">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-3">
            <span className="text-xs font-medium tracking-wide">{pageCountdown.label}</span>
            <CountdownTimer endsAt={pageCountdown.endsAt} variant="banner" />
          </div>
        </div>
      )}

      <main className="flex-1 relative z-10">
        {loading && products.length === 0 ? (
          <div className="max-w-7xl mx-auto px-4 py-20 text-center text-sm text-[#6B5D4D]">
            Opening the sacred sanctum...
          </div>
        ) : route.page === 'home' ? (
          <StorefrontHome
            products={products}
            homepage={homepage}
            currency={currency}
            rates={currencyRates}
            onSelectProduct={openProductBySlug}
            onSelectCategory={openCategory}
            onQuickAdd={(p) => addToCart(p)}
            onOpenAbout={() => navigateTo({page: 'about'})}
          />
        ) : route.page === 'category' ? (
          <CategoryPage
            products={products}
            categories={homepage.categories}
            activeCategorySlug={route.slug}
            currency={currency}
            rates={currencyRates}
            {...(pageCountdown ? {pageCountdown} : {})}
            onChangeCurrency={handleCurrencyChange}
            onSelectCategory={openCategory}
            onSelectProduct={openProductBySlug}
            onQuickAdd={(p) => addToCart(p)}
          />
        ) : route.page === 'product' && selectedProduct ? (
          <ProductDetailView
            product={selectedProduct}
            relatedProducts={products.filter((p) => p.id !== selectedProduct.id)}
            currency={currency}
            rates={currencyRates}
            onChangeCurrency={handleCurrencyChange}
            onBackHome={() => navigateTo({page: 'home'})}
            onSelectProduct={openProductBySlug}
            onAddToCart={(product, variantId, qty, openCheckout) => {
              addToCart(product, variantId, qty);
              if (openCheckout) {
                setCartOpen(false);
                navigateTo({page: 'cart'});
              }
            }}
          />
        ) : route.page === 'cart' ? (
          <CartCheckoutPage
            items={cart}
            products={products}
            currency={currency}
            rates={currencyRates}
            gateways={gateways}
            onChangeCurrency={handleCurrencyChange}
            onBackHome={() => navigateTo({page: 'home'})}
            onUpdateQty={updateCartQty}
            onRemoveItem={removeCartItem}
            onOrderSuccess={() => {
              setCart([]);
              void loadStorefront();
            }}
          />
        ) : route.page === 'track' ? (
          <TrackOrderPage />
        ) : route.page === 'about' ? (
          <AboutUsPage
            storyBanner={homepage.storyBanner}
            onBrowseCatalog={() => openCategory('all')}
          />
        ) : route.page === 'contact' ? (
          <ContactUsPage supportEmail={supportEmail} />
        ) : route.page === 'policies' ? (
          <PoliciesPage storeName={storeName} />
        ) : route.page === 'account' ? (
          <CustomerAccountPage
            currency={currency}
            rates={currencyRates}
            onProfileChange={setCustomerProfile}
            onBackHome={() => navigateTo({page: 'home'})}
          />
        ) : (
          <AdminPanel
            onCatalogChanged={() => {
              void loadStorefront();
            }}
            onClose={() => navigateTo({page: 'home'})}
          />
        )}
      </main>

      <footer className="relative z-10 bg-[#1F1A16] text-[#E9DFD0] border-t border-[#362D24] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
          <div className="space-y-3">
            <p className="font-display text-2xl text-white">{storeName}</p>
            <p className="text-xs text-[#C7B8A1] leading-relaxed">
              Lab-certified Himalayan Rudraksha beads, Kumbakonam lost-wax brass idols, and natural
              Sphatik sanctum artifacts shipped pan-India & worldwide.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-[#D8B46C] font-semibold">
              Collections
            </p>
            <ul className="space-y-1.5 text-xs text-[#D5C9B6]">
              {homepage.categories.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => openCategory(c.slug)}
                    className="hover:text-white transition"
                  >
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-[#D8B46C] font-semibold">
              Devotee Care
            </p>
            <ul className="space-y-1.5 text-xs text-[#D5C9B6]">
              <li>
                <button type="button" onClick={() => navigateTo({page: 'track'})} className="hover:text-white">
                  Track Order
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateTo({page: 'account'})} className="hover:text-white">
                  My Account
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateTo({page: 'policies'})} className="hover:text-white">
                  Shipping & Authenticity Policies
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateTo({page: 'contact'})} className="hover:text-white">
                  Contact Sanctum
                </button>
              </li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-[#D8B46C] font-semibold">
              Sanctum Promise
            </p>
            <p className="text-xs text-[#C7B8A1] leading-relaxed">
              Every prepaid order includes a complimentary 5 Mukhi Nepali Rudraksha bead and
              independent laboratory verification certificate.
            </p>
          </div>
        </div>
        <div className="border-t border-[#332A21] py-4 px-4 text-center text-[11px] text-[#A89882]">
          © {new Date().getFullYear()} {storeName}. All rights reserved.
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        items={cart}
        products={products}
        currency={currency}
        rates={currencyRates}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onGoToCartPage={() => {
          setCartOpen(false);
          navigateTo({page: 'cart'});
        }}
      />
    </div>
  );
}
