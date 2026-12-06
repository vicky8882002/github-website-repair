import {useEffect, useState, type FormEvent} from 'react';
import {useServerFn} from '@tanstack/react-start';
import {
  Bell,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  LogOut,
  Mail,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import {SocialSignIn} from './SocialSignIn';
import {Authenticator} from './Authenticator';
import {Button} from '@/components/ui/button';
import {Switch} from '@/components/ui/switch';
import {INITIAL_AUTH_OPTIONS, publicAuthOptions, type PublicAuthOptions} from '@/lib/authOptions';
import {supabase} from '@/integrations/supabase/client';
import {
  checkAdminAccess,
  createManualAdminOrder,
  deleteAdminCmsPage,
  deleteAdminCoupon,
  deleteAdminProduct,
  getAdminDashboardData,
  saveAdminCmsPage,
  saveAdminCoupon,
  saveAdminProduct,
  saveAdminSettings,
  toggleAdminCustomerDisabled,
  updateAdminOrderStatus,
} from '@/lib/admin.functions';
import type {
  ContactInquiry,
  CurrencyCode,
  Order,
  OrderStatus,
  Product,
  ProductNotificationSubscriber,
  StoreSettings,
} from '@/lib/storeTypes';
import {formatINR} from '@/lib/storeTypes';

interface AdminPanelProps {
  onCatalogChanged: () => void;
  onClose: () => void;
}

type AdminTab = 'products' | 'orders' | 'coupons' | 'pages' | 'customers' | 'inquiries' | 'settings';

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  disabled: boolean;
  createdAt: string;
}

interface CouponRow {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxUses: number | null;
  usedCount: number;
  freeShipping: boolean;
  expiresAt: string | null;
  active: boolean;
}

interface CmsPageRow {
  id: string;
  title: string;
  slug: string;
  contentType: 'page' | 'post';
  excerpt: string;
  body: string;
  published: boolean;
  updatedAt: string;
}

export function AdminPanel({onCatalogChanged, onClose}: AdminPanelProps) {
  const checkAdminFn = useServerFn(checkAdminAccess);
  const loadDashboardFn = useServerFn(getAdminDashboardData);
  const saveProductFn = useServerFn(saveAdminProduct);
  const deleteProductFn = useServerFn(deleteAdminProduct);
  const updateOrderFn = useServerFn(updateAdminOrderStatus);
  const saveSettingsFn = useServerFn(saveAdminSettings);
  const createManualOrderFn = useServerFn(createManualAdminOrder);
  const toggleCustomerFn = useServerFn(toggleAdminCustomerDisabled);
  const saveCouponFn = useServerFn(saveAdminCoupon);
  const deleteCouponFn = useServerFn(deleteAdminCoupon);
  const saveCmsPageFn = useServerFn(saveAdminCmsPage);
  const deleteCmsPageFn = useServerFn(deleteAdminCmsPage);

  const [authOptions, setAuthOptions] = useState<PublicAuthOptions>(INITIAL_AUTH_OPTIONS);
  const [checking, setChecking] = useState(true);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [tab, setTab] = useState<AdminTab>('products');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [notifications, setNotifications] = useState<ProductNotificationSubscriber[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [cmsPages, setCmsPages] = useState<CmsPageRow[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);

  const [manualForm, setManualForm] = useState({
    customerName: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pinCode: '',
    productId: '',
    quantity: 1,
    paymentMethod: 'prepaid' as 'prepaid' | 'cod',
  });
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'percent' as 'percent' | 'fixed',
    discountValue: 10,
    minOrderAmount: 0,
    freeShipping: false,
  });
  const [cmsForm, setCmsForm] = useState({
    title: '',
    contentType: 'page' as 'page' | 'post',
    excerpt: '',
    body: '',
    published: true,
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [prodForm, setProdForm] = useState({
    name: '',
    sku: '',
    category: 'Rudraksha',
    regularPrice: 1999,
    salePrice: 1299,
    stock: 15,
    origin: 'Himalayan Nepal',
    weightOrSize: '',
    badge: 'Lab Certified',
    shortDescription: '',
    description: '',
    ritualNote: '',
    imageUrl: '/images/product_nirakar_rudraksha_1796471959626.jpg',
    prepaidBonusEligible: true,
    featured: false,
    status: 'published' as 'published' | 'draft',
  });

  const refreshAdmin = async () => {
    setChecking(true);
    setError('');
    try {
      const {
        data: {user},
      } = await supabase.auth.getUser();
      if (!user) {
        setSignedInEmail(null);
        setIsAdmin(false);
        setChecking(false);
        return;
      }
      setSignedInEmail(user.email ?? null);
      const access = await checkAdminFn();
      setIsAdmin(access.isAdmin);
      if (access.isAdmin) {
        const data = await loadDashboardFn();
        setProducts(data.products);
        setOrders(data.orders);
        setCustomers(data.customers);
        setInquiries(data.inquiries);
        setNotifications(data.notifications);
        setCoupons(data.coupons);
        setCmsPages(data.cmsPages);
        setSettings(data.settings);
        if (data.products[0] && !manualForm.productId) {
          setManualForm((prev) => ({...prev, productId: data.products[0]?.id ?? ''}));
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load admin dashboard.');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    void refreshAdmin();
    void fetch('/api/storefront/config').then(r => r.json()).then(cfg => { if (cfg.auth) setAuthOptions(cfg.auth); });
    const changed = () => { void refreshAdmin(); };
    window.addEventListener('petals-auth-change', changed);
    return () => window.removeEventListener('petals-auth-change', changed);
  }, []);

  async function handleAdminSignIn(e: FormEvent) {
    e.preventDefault();
    setError('');
    const {error: err} = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (err) {
      setError(err.message);
      return;
    }
    await refreshAdmin();
  }

  function startEditProduct(p: Product) {
    setEditingId(p.id);
    setProdForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      regularPrice: p.regularPrice,
      salePrice: p.salePrice,
      stock: p.stock,
      origin: p.origin,
      weightOrSize: p.weightOrSize,
      badge: p.badge,
      shortDescription: p.shortDescription,
      description: p.description,
      ritualNote: p.ritualNote,
      imageUrl: p.imageUrl,
      prepaidBonusEligible: p.prepaidBonusEligible,
      featured: p.featured,
      status: p.status,
    });
  }

  async function handleSaveProduct(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await saveProductFn({
        data: editingId ? {id: editingId, ...prodForm} : {...prodForm},
      });
      setNotice(editingId ? 'Product updated.' : 'Product created.');
      setEditingId(null);
      setProdForm({
        name: '',
        sku: '',
        category: 'Rudraksha',
        regularPrice: 1999,
        salePrice: 1299,
        stock: 15,
        origin: 'Himalayan Nepal',
        weightOrSize: '',
        badge: 'Lab Certified',
        shortDescription: '',
        description: '',
        ritualNote: '',
        imageUrl: '/images/product_nirakar_rudraksha_1796471959626.jpg',
        prepaidBonusEligible: true,
        featured: false,
        status: 'published',
      });
      await refreshAdmin();
      onCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    }
  }

  async function handleDeleteProduct(id: string) {
    if (!window.confirm('Delete this product from the catalog?')) return;
    try {
      await deleteProductFn({data: {id}});
      setNotice('Product deleted.');
      await refreshAdmin();
      onCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete product.');
    }
  }

  async function handleOrderStatusChange(id: string, status: OrderStatus) {
    try {
      await updateOrderFn({data: {id, status}});
      setNotice('Order status updated.');
      await refreshAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update order status.');
    }
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settings || savingSettings) return;
    setSavingSettings(true);
    setError('');
    setNotice('');
    try {
      await saveSettingsFn({data: {settings}});
      setAuthOptions(publicAuthOptions(settings.auth));
      setNotice('Store settings saved.');
      onCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  }

  function exportProductsCsv() {
    const headers = ['id', 'sku', 'name', 'category', 'regularPrice', 'salePrice', 'stock', 'status'];
    const rows = products.map((p) =>
      [p.id, p.sku, `"${p.name.replace(/"/g, '""')}"`, p.category, p.regularPrice, p.salePrice, p.stock, p.status].join(','),
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'petals-crystal-products.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCreateManualOrder(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await createManualOrderFn({
        data: {
          ...manualForm,
          paymentGatewayId: manualForm.paymentMethod === 'cod' ? 'cod' : 'upi_direct',
          displayCurrency: settings?.currency.defaultCurrency ?? 'INR',
        },
      });
      setNotice(`Manual order ${res.order.orderNumber} recorded.`);
      setManualForm((prev) => ({
        ...prev,
        customerName: '',
        phone: '',
        email: '',
        address: '',
        city: '',
        state: '',
        pinCode: '',
        quantity: 1,
      }));
      await refreshAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create manual order.');
    }
  }

  async function handleSaveCoupon(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await saveCouponFn({data: {...couponForm, active: true}});
      setNotice(`Coupon ${couponForm.code.toUpperCase()} saved.`);
      setCouponForm({code: '', discountType: 'percent', discountValue: 10, minOrderAmount: 0, freeShipping: false});
      await refreshAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save coupon.');
    }
  }

  async function handleSaveCmsPage(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await saveCmsPageFn({data: cmsForm});
      setNotice(`${cmsForm.contentType === 'post' ? 'Post' : 'Page'} saved.`);
      setCmsForm({title: '', contentType: 'page', excerpt: '', body: '', published: true});
      await refreshAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save page.');
    }
  }

  if (checking) {
    return (
      <section className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-[#6B5D4D]">
        Checking admin access...
      </section>
    );
  }

  if (!signedInEmail) {
    return (
      <section className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white border border-[#E4D9C8] rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#F5EFE6] text-[#8A5A1E] mb-3">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-display text-3xl text-[#1F1A16]">Sanctum Admin</h1>
            <p className="text-xs text-[#6B5D4D] mt-1">
              Sign in with an administrator account to manage catalog, orders, and store settings.
            </p>
          </div>
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}
          <div className="mb-5"><SocialSignIn options={authOptions} admin onError={setError} /></div>
          <form onSubmit={handleAdminSignIn} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin email"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD2BE] text-sm"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD2BE] text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#1F1A16] text-white text-sm font-medium hover:bg-[#332B24]"
            >
              Sign In to Admin
            </button>
          </form>
          <Button asChild variant="link" className="w-full mt-2"><a href="/reset-password">Forgot password?</a></Button>
          <button
            type="button"
            onClick={onClose}
            className="w-full mt-4 text-xs text-[#6B5D4D] hover:text-[#1F1A16]"
          >
            ← Return to Storefront
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <Authenticator enabled={false}>
      <section className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white border border-[#E4D9C8] rounded-2xl p-6 text-center space-y-4">
          <Lock className="w-8 h-8 text-[#8A5A1E] mx-auto" />
          <h1 className="font-display text-2xl text-[#1F1A16]">Admin Role Required</h1>
          <p className="text-sm text-[#6B5D4D]">
            You are signed in as <strong>{signedInEmail}</strong>, which does not currently have
            the store administrator role assigned.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#DFD2BE] text-xs font-medium"
            >
              Back to Store
            </button>
            <button
              type="button"
              onClick={async () => {
                await supabase.auth.signOut();
                await refreshAdmin();
              }}
              className="px-4 py-2 rounded-xl bg-[#1F1A16] text-white text-xs font-medium"
            >
              Switch Account
            </button>
          </div>
        </div>
      </section>
      </Authenticator>
    );
  }

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <Authenticator enabled={authOptions.authenticator}>
    <section className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4D9C8] pb-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#8A5A1E] font-medium">
            Petals Crystal Store · Admin Console
          </p>
          <h1 className="font-display text-3xl text-[#1F1A16]">Store Operations</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#DFD2BE] text-xs font-medium text-[#4A3E32] hover:bg-white"
          >
            View Storefront
          </button>
          <button
            type="button"
            onClick={async () => {
              await supabase.auth.signOut();
              await refreshAdmin();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F1A16] text-white text-xs font-medium"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
          <p className="text-xs text-[#6B5D4D]">Catalog Items</p>
          <p className="font-display text-2xl font-semibold text-[#1F1A16] mt-1">
            {products.length}
          </p>
        </div>
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
          <p className="text-xs text-[#6B5D4D]">Total Orders</p>
          <p className="font-display text-2xl font-semibold text-[#1F1A16] mt-1">{orders.length}</p>
        </div>
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
          <p className="text-xs text-[#6B5D4D]">Gross Revenue</p>
          <p className="font-display text-2xl font-semibold text-[#1F1A16] mt-1">
            {formatINR(totalRevenue)}
          </p>
        </div>
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
          <p className="text-xs text-[#6B5D4D]">Inquiries & Alerts</p>
          <p className="font-display text-2xl font-semibold text-[#1F1A16] mt-1">
            {inquiries.length + notifications.length}
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {notice}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          {id: 'products', label: 'Products', icon: ShoppingBag},
          {id: 'orders', label: 'Orders', icon: Package},
          {id: 'coupons', label: 'Coupons', icon: Tag},
          {id: 'pages', label: 'Posts & Pages', icon: FileText},
          {id: 'customers', label: 'Customers', icon: Users},
          {id: 'inquiries', label: 'Inquiries & Alerts', icon: Mail},
          {id: 'settings', label: 'Store Settings', icon: Settings},
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as AdminTab)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border transition ${
                tab === t.id
                  ? 'bg-[#1F1A16] text-white border-[#1F1A16]'
                  : 'bg-white text-[#4A3E32] border-[#E4D9C8] hover:border-[#B58938]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveProduct}
            className="bg-white border border-[#E4D9C8] rounded-2xl p-5 space-y-3 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-medium text-sm text-[#1F1A16] flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#8A5A1E]" />
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="text-xs text-[#6B5D4D] underline"
                >
                  Cancel
                </button>
              )}
            </div>
            <input
              required
              placeholder="Product Name"
              value={prodForm.name}
              onChange={(e) => setProdForm({...prodForm, name: e.target.value})}
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="SKU"
                value={prodForm.sku}
                onChange={(e) => setProdForm({...prodForm, sku: e.target.value})}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
              />
              <input
                placeholder="Category"
                value={prodForm.category}
                onChange={(e) => setProdForm({...prodForm, category: e.target.value})}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min={0}
                placeholder="MRP (₹)"
                value={prodForm.regularPrice}
                onChange={(e) => setProdForm({...prodForm, regularPrice: Number(e.target.value)})}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
              />
              <input
                type="number"
                min={0}
                placeholder="Sale (₹)"
                value={prodForm.salePrice}
                onChange={(e) => setProdForm({...prodForm, salePrice: Number(e.target.value)})}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
              />
              <input
                type="number"
                min={0}
                placeholder="Stock"
                value={prodForm.stock}
                onChange={(e) => setProdForm({...prodForm, stock: Number(e.target.value)})}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
              />
            </div>
            <input
              placeholder="Image URL (e.g. /images/...)"
              value={prodForm.imageUrl}
              onChange={(e) => setProdForm({...prodForm, imageUrl: e.target.value})}
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
            />
            <textarea
              rows={2}
              placeholder="Short description"
              value={prodForm.shortDescription}
              onChange={(e) => setProdForm({...prodForm, shortDescription: e.target.value})}
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
            />
            <div className="flex items-center gap-4 text-xs text-[#4A3E32]">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={prodForm.featured}
                  onChange={(e) => setProdForm({...prodForm, featured: e.target.checked})}
                />
                Featured
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={prodForm.prepaidBonusEligible}
                  onChange={(e) =>
                    setProdForm({...prodForm, prepaidBonusEligible: e.target.checked})
                  }
                />
                Free 5 Mukhi Gift
              </label>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#1F1A16] text-white text-xs font-medium hover:bg-[#332B24]"
            >
              {editingId ? 'Save Changes' : 'Create Product'}
            </button>
          </form>

          <div className="lg:col-span-2 bg-white border border-[#E4D9C8] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-medium text-sm text-[#1F1A16]">Catalog ({products.length})</h2>
              <button
                type="button"
                onClick={exportProductsCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DFD2BE] text-xs font-medium hover:bg-[#FAF7F2]"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
            <div className="divide-y divide-[#EFE6D7]">
              {products.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-12 h-12 rounded-lg object-cover border border-[#E4D9C8]"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1F1A16] truncate">{p.name}</p>
                      <p className="text-xs text-[#6B5D4D]">
                        {p.category} · {formatINR(p.salePrice)} · Stock: {p.stock}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditProduct(p)}
                      className="px-3 py-1.5 rounded-lg border border-[#DFD2BE] text-xs hover:bg-[#FAF7F2]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      aria-label={`Delete ${p.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateManualOrder}
            className="bg-white border border-[#E4D9C8] rounded-2xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-medium text-sm text-[#1F1A16] flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#8A5A1E]" />
              Manual Order / Devotee Booking
            </h2>
            <input
              required
              placeholder="Customer Name"
              value={manualForm.customerName}
              onChange={(e) => setManualForm({...manualForm, customerName: e.target.value})}
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="10-Digit Mobile"
                value={manualForm.phone}
                onChange={(e) => setManualForm({...manualForm, phone: e.target.value})}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
              />
              <input
                type="email"
                placeholder="Email"
                value={manualForm.email}
                onChange={(e) => setManualForm({...manualForm, email: e.target.value})}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
              />
            </div>
            <input
              required
              placeholder="Street Address"
              value={manualForm.address}
              onChange={(e) => setManualForm({...manualForm, address: e.target.value})}
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                placeholder="City"
                value={manualForm.city}
                onChange={(e) => setManualForm({...manualForm, city: e.target.value})}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
              />
              <input
                placeholder="State"
                value={manualForm.state}
                onChange={(e) => setManualForm({...manualForm, state: e.target.value})}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
              />
              <input
                required
                placeholder="PIN Code"
                value={manualForm.pinCode}
                onChange={(e) => setManualForm({...manualForm, pinCode: e.target.value})}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={manualForm.productId}
                onChange={(e) => setManualForm({...manualForm, productId: e.target.value})}
                className="col-span-2 px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs bg-white"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatINR(p.salePrice)})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={20}
                value={manualForm.quantity}
                onChange={(e) => setManualForm({...manualForm, quantity: Number(e.target.value)})}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
              />
            </div>
            <select
              value={manualForm.paymentMethod}
              onChange={(e) =>
                setManualForm({...manualForm, paymentMethod: e.target.value as 'prepaid' | 'cod'})
              }
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs bg-white"
            >
              <option value="prepaid">Prepaid / UPI / Phone Booking</option>
              <option value="cod">Cash on Delivery (COD)</option>
            </select>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#1F1A16] text-white text-xs font-medium hover:bg-[#332B24]"
            >
              Create Manual Order
            </button>
          </form>

          <div className="lg:col-span-2 bg-white border border-[#E4D9C8] rounded-2xl p-5 space-y-3">
            <h2 className="font-medium text-sm text-[#1F1A16]">Orders ({orders.length})</h2>
          {orders.length === 0 ? (
            <p className="text-xs text-[#6B5D4D] py-6">No orders placed yet.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 rounded-xl border border-[#E4D9C8] flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="font-mono text-xs font-semibold text-[#1F1A16]">
                      {order.orderNumber} · {formatINR(order.totalAmount)}
                    </p>
                    <p className="text-xs text-[#4A3E32]">
                      {order.customerName} ({order.phone}) · {order.city}, {order.pinCode}
                    </p>
                    <p className="text-[11px] text-[#6B5D4D]">
                      {order.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                    </p>
                  </div>
                  <select
                    value={order.status}
                    onChange={(e) =>
                      handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                    }
                    className="px-3 py-1.5 rounded-xl border border-[#DFD2BE] text-xs bg-[#FAF7F2]"
                  >
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              ))}
            </div>
          )}
          </div>
        </div>
      )}

      {tab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveCoupon}
            className="bg-white border border-[#E4D9C8] rounded-2xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-medium text-sm text-[#1F1A16]">Create Discount Coupon</h2>
            <input
              required
              placeholder="Code (e.g. SHIVA10)"
              value={couponForm.code}
              onChange={(e) => setCouponForm({...couponForm, code: e.target.value.toUpperCase()})}
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs uppercase"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={couponForm.discountType}
                onChange={(e) =>
                  setCouponForm({...couponForm, discountType: e.target.value as 'percent' | 'fixed'})
                }
                className="px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs bg-white"
              >
                <option value="percent">Percentage (%)</option>
                <option value="fixed">Fixed Cart (₹)</option>
              </select>
              <input
                type="number"
                min={1}
                value={couponForm.discountValue}
                onChange={(e) => setCouponForm({...couponForm, discountValue: Number(e.target.value)})}
                placeholder="Value"
                className="px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
              />
            </div>
            <input
              type="number"
              min={0}
              value={couponForm.minOrderAmount}
              onChange={(e) => setCouponForm({...couponForm, minOrderAmount: Number(e.target.value)})}
              placeholder="Minimum Order (₹)"
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
            />
            <label className="flex items-center gap-2 text-xs text-[#4A3E32]">
              <input
                type="checkbox"
                checked={couponForm.freeShipping}
                onChange={(e) => setCouponForm({...couponForm, freeShipping: e.target.checked})}
              />
              Include Free Shipping
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#1F1A16] text-white text-xs font-medium"
            >
              Save Coupon
            </button>
          </form>
          <div className="lg:col-span-2 bg-white border border-[#E4D9C8] rounded-2xl p-5 space-y-3">
            <h2 className="font-medium text-sm text-[#1F1A16]">Active Coupons ({coupons.length})</h2>
            {coupons.length === 0 ? (
              <p className="text-xs text-[#6B5D4D]">No coupons created yet.</p>
            ) : (
              coupons.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl border border-[#E4D9C8] flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-mono font-semibold text-[#1F1A16]">{c.code}</p>
                    <p className="text-[#6B5D4D]">
                      {c.discountType === 'percent' ? `${c.discountValue}% off` : `₹${c.discountValue} off`}
                      {c.minOrderAmount > 0 ? ` · Min ₹${c.minOrderAmount}` : ''} · Used {c.usedCount}×
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCouponFn({data: {id: c.id}});
                      await refreshAdmin();
                    }}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'pages' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveCmsPage}
            className="bg-white border border-[#E4D9C8] rounded-2xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-medium text-sm text-[#1F1A16]">Create Post or Page</h2>
            <input
              required
              placeholder="Title"
              value={cmsForm.title}
              onChange={(e) => setCmsForm({...cmsForm, title: e.target.value})}
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
            />
            <select
              value={cmsForm.contentType}
              onChange={(e) =>
                setCmsForm({...cmsForm, contentType: e.target.value as 'page' | 'post'})
              }
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs bg-white"
            >
              <option value="page">Storefront Page</option>
              <option value="post">Sanctum Blog Post</option>
            </select>
            <input
              placeholder="Short excerpt"
              value={cmsForm.excerpt}
              onChange={(e) => setCmsForm({...cmsForm, excerpt: e.target.value})}
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
            />
            <textarea
              required
              rows={4}
              placeholder="Content body..."
              value={cmsForm.body}
              onChange={(e) => setCmsForm({...cmsForm, body: e.target.value})}
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#1F1A16] text-white text-xs font-medium"
            >
              Publish Content
            </button>
          </form>
          <div className="lg:col-span-2 bg-white border border-[#E4D9C8] rounded-2xl p-5 space-y-3">
            <h2 className="font-medium text-sm text-[#1F1A16]">
              Published Posts &amp; Pages ({cmsPages.length})
            </h2>
            {cmsPages.length === 0 ? (
              <p className="text-xs text-[#6B5D4D]">No custom posts or pages created yet.</p>
            ) : (
              cmsPages.map((pg) => (
                <div
                  key={pg.id}
                  className="p-3 rounded-xl border border-[#E4D9C8] flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-medium text-[#1F1A16]">
                      {pg.title}{' '}
                      <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-[#EFE6D7] text-[#6B4614]">
                        {pg.contentType}
                      </span>
                    </p>
                    <p className="text-[#6B5D4D]">/{pg.slug}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCmsPageFn({data: {id: pg.id}});
                      await refreshAdmin();
                    }}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'customers' && (
        <div className="bg-white border border-[#E4D9C8] rounded-2xl p-5 space-y-3">
          <h2 className="font-medium text-sm text-[#1F1A16]">
            Registered Devotees ({customers.length})
          </h2>
          {customers.length === 0 ? (
            <p className="text-xs text-[#6B5D4D] py-6">No customer accounts yet.</p>
          ) : (
            <div className="divide-y divide-[#EFE6D7]">
              {customers.map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-[#1F1A16]">{c.name || c.email}</p>
                    <p className="text-[#6B5D4D]">
                      {c.email} {c.phone ? `· ${c.phone}` : ''}
                    </p>
                  </div>
                  <span className="text-[#6B5D4D]">
                    Joined {new Date(c.createdAt).toLocaleDateString('en-IN')}
                  </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleCustomerFn({data: {id: c.id, disabled: !c.disabled}});
                        await refreshAdmin();
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium ${
                        c.disabled
                          ? 'border-red-200 bg-red-50 text-red-700'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {c.disabled ? 'Disabled (Enable)' : 'Active (Disable)'}
                    </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'inquiries' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E4D9C8] rounded-2xl p-5 space-y-3">
            <h2 className="font-medium text-sm text-[#1F1A16]">
              Contact Inquiries ({inquiries.length})
            </h2>
            {inquiries.length === 0 ? (
              <p className="text-xs text-[#6B5D4D]">No contact inquiries yet.</p>
            ) : (
              inquiries.map((inq) => (
                <div key={inq.id} className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D9C8]">
                  <p className="text-xs font-semibold text-[#1F1A16]">{inq.subject}</p>
                  <p className="text-[11px] text-[#6B5D4D]">
                    {inq.name} · {inq.email} {inq.phone ? `· ${inq.phone}` : ''}
                  </p>
                  <p className="text-xs text-[#3A3026] mt-1">{inq.message}</p>
                </div>
              ))
            )}
          </div>
          <div className="bg-white border border-[#E4D9C8] rounded-2xl p-5 space-y-3">
            <h2 className="font-medium text-sm text-[#1F1A16] flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-[#8A5A1E]" />
              Restock & Arrival Alerts ({notifications.length})
            </h2>
            {notifications.length === 0 ? (
              <p className="text-xs text-[#6B5D4D]">No subscribers yet.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D9C8] text-xs"
                >
                  <p className="font-medium text-[#1F1A16]">{n.email}</p>
                  <p className="text-[#6B5D4D]">{n.productName}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'settings' && settings && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-[#E4D9C8] rounded-2xl p-6 space-y-4 max-w-2xl"
        >
          <h2 className="font-medium text-sm text-[#1F1A16]">Storefront Configuration</h2>
          <fieldset className="space-y-3 border-b border-border pb-4 text-foreground">
            <legend className="font-medium text-sm mb-3">Login &amp; Security</legend>
            {([
              ['googleLoginEnabled', 'Show Google sign-in'],
              ['microsoftLoginEnabled', 'Show Microsoft sign-in'],
              ['lovableLoginEnabled', 'Show Lovable sign-in'],
              ['oidcLoginEnabled', 'Show company SSO (OIDC)'],
              ['allowAdminSso', 'Show social sign-in on admin login'],
              ['authenticatorAppEnabled', 'Allow optional authenticator setup'],
            ] as const).map(([key, label]) => <label key={key} className="flex items-center justify-between gap-4 text-sm">
              {label}<Switch checked={Boolean(settings.auth[key])} onCheckedChange={checked => setSettings({...settings, auth: {...settings.auth, [key]: checked}})} />
            </label>)}
          </fieldset>
          <div>
            <label className="block text-xs font-medium text-[#4A3E32] mb-1">
              Website Name (Updates Navbar, Footer, Policies &amp; Browser Title Across All Pages)
            </label>
            <input
              value={settings.storeName ?? ''}
              onChange={(e) => setSettings({...settings, storeName: e.target.value})}
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-sm"
            />
          </div>
          <div className="pt-2 border-t border-[#EFE6D7] space-y-2">
            <label className="block text-xs font-medium text-[#4A3E32]">
              Default Store Currency &amp; Enabled Visitor Currencies
            </label>
            <select
              value={settings.currency.defaultCurrency}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  currency: {
                    ...settings.currency,
                    defaultCurrency: e.target.value as CurrencyCode,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-sm bg-white"
            >
              {(['INR', 'USD', 'EUR', 'GBP'] as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-3 pt-1">
              {(['INR', 'USD', 'EUR', 'GBP'] as CurrencyCode[]).map((code) => {
                const enabled = (settings.currency.enabledCurrencies ?? ['INR', 'USD', 'EUR', 'GBP']).includes(code);
                return (
                  <label key={code} className="flex items-center gap-1.5 text-xs text-[#4A3E32]">
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) => {
                        const current = settings.currency.enabledCurrencies ?? ['INR', 'USD', 'EUR', 'GBP'];
                        const next = e.target.checked
                          ? Array.from(new Set([...current, code]))
                          : current.filter((c) => c !== code);
                        setSettings({
                          ...settings,
                          currency: {
                            ...settings.currency,
                            enabledCurrencies: next.length > 0 ? next : ['INR'],
                          },
                        });
                      }}
                    />
                    {code}
                  </label>
                );
              })}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#4A3E32] pt-2 border-t border-[#EFE6D7]">
            <input
              type="checkbox"
              checked={settings.reviewsEnabled !== false}
              onChange={(e) => setSettings({...settings, reviewsEnabled: e.target.checked})}
            />
            Enable Product Ratings &amp; Reviews Across Storefront
          </label>
          <div>
            <label className="block text-xs text-[#6B5D4D] mb-1">Festival Backdrop Theme</label>
            <select
              value={settings.homepage.festivalBackdrop?.mode ?? 'auto'}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  homepage: {
                    ...settings.homepage,
                    festivalBackdrop: {
                      mode: e.target.value as NonNullable<
                        StoreSettings['homepage']['festivalBackdrop']
                      >['mode'],
                    },
                  },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-sm bg-white"
            >
              <option value="auto">Auto (By Season)</option>
              <option value="diwali">Diwali</option>
              <option value="shivaratri">Maha Shivaratri</option>
              <option value="navratri">Navratri</option>
              <option value="holi">Holi</option>
              <option value="christmas">Winter Sanctum</option>
              <option value="summer">Summer Grishma</option>
              <option value="off">Off</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={savingSettings}
            className="px-5 py-2.5 rounded-xl bg-[#1F1A16] text-white text-xs font-medium hover:bg-[#332B24] disabled:opacity-50"
          >
            {savingSettings ? 'Saving Settings…' : 'Save Settings'}
          </button>
        </form>
      )}
    </section>
    </Authenticator>
  );
}