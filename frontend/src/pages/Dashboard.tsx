import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Package, IndianRupee, TrendingUp, AlertTriangle, Plus, Receipt, BarChart3, Store, Save } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { api } from '../lib/api';
import type { DashboardStats, Invoice } from '../lib/api';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

/** Format a number as ₹ currency string. */
function formatINR(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  // Store Profile State
  const [shopName, setShopName] = useState('SmartBilling');
  const [shopAddress, setShopAddress] = useState('123 Enterprise Avenue\nTech District');
  const [shopPhone, setShopPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [statsData, invoicesData, profileData] = await Promise.all([
          api.getDashboardStats(),
          api.getInvoices(),
          api.getSettings()
        ]);
        setStats(statsData);
        setInvoices(invoicesData);
        if (profileData) {
          setShopName(profileData.shop_name);
          setShopAddress(profileData.address);
          setShopPhone(profileData.phone || '');
        }
      } catch (err) {
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  const statCards = stats
    ? [
        { title: 'Total Revenue', value: formatINR(stats.total_revenue), icon: IndianRupee, alert: false },
        { title: 'Total Products', value: String(stats.total_products), icon: Package, alert: false },
        { title: 'Low Stock Items', value: String(stats.low_stock_count), icon: AlertTriangle, alert: stats.low_stock_count > 0 },
        { title: 'Pending Invoices', value: String(stats.active_invoices), icon: TrendingUp, alert: false },
      ]
    : [];

  const isEmpty = stats && stats.total_products === 0 && stats.total_revenue === 0 && invoices.length === 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard Overview</h1>
        <p className="text-gray-500 dark:text-gray-400">Welcome back! Here's what's happening today.</p>
      </div>

      {/* Empty-state onboarding for new users */}
      {!loading && isEmpty && (
        <Card className="border-primary-200 dark:border-primary-800 bg-gradient-to-br from-primary-50/50 to-white dark:from-primary-900/10 dark:to-gray-900 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/10 blur-3xl rounded-full" />
          <CardContent className="p-8 relative z-10">
            <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">Welcome to StockIntel! 🎉</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-xl">Get started by adding your first product, then create an invoice to see your dashboard come alive with real data.</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/products">
                <Button>
                  <Plus className="w-4 h-4 mr-2" /> Add Your First Product
                </Button>
              </Link>
              <Link to="/billing">
                <Button variant="secondary">
                  <Receipt className="w-4 h-4 mr-2" /> Create an Invoice
                </Button>
              </Link>
              <Link to="/analytics">
                <Button variant="ghost">
                  <BarChart3 className="w-4 h-4 mr-2" /> View Analytics
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="h-4 w-1/2 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-3" />
                <div className="h-8 w-1/3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  {stat.title}
                </CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.alert ? 'text-red-500' : 'text-gray-500'}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-12 md:col-span-7 lg:col-span-9">
          <CardHeader>
            <CardTitle>Recent Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {invoices.length === 0 && !loading ? (
                <p className="text-sm text-gray-500 text-center py-4">No invoices yet. Create one from the Billing page.</p>
              ) : (
                invoices.slice(0, 5).map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4 last:border-0 last:pb-0">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                        <span className="font-medium text-sm text-gray-600 dark:text-gray-300">
                          {inv.customer_name.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium">{inv.customer_name}</p>
                        <p className="text-xs text-gray-500">{new Date(inv.created_at).toLocaleDateString('en-IN')}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatINR(inv.total_amount)}</p>
                      <Badge variant={inv.status === 'paid' ? 'success' : 'warning'}>
                        {inv.status === 'paid' ? 'Paid' : 'Pending'}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Intelligence Insights</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats && stats.low_stock_count > 0 && (
              <div className="bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300 p-4 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-red-500" />
                <div>
                  <p className="font-semibold text-sm">Low Stock Alert</p>
                  <p className="text-xs mt-1 opacity-90">
                    {stats.low_stock_count} product{stats.low_stock_count > 1 ? 's are' : ' is'} running low on stock. Check the Products page.
                  </p>
                </div>
              </div>
            )}
            {stats && stats.active_invoices > 0 && (
              <div className="bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300 p-4 rounded-xl flex items-start gap-3">
                <TrendingUp className="w-5 h-5 shrink-0 mt-0.5 text-yellow-500" />
                <div>
                  <p className="font-semibold text-sm">Pending Collections</p>
                  <p className="text-xs mt-1 opacity-90">
                    {stats.active_invoices} invoice{stats.active_invoices > 1 ? 's' : ''} awaiting payment.
                  </p>
                </div>
              </div>
            )}
            {stats && stats.low_stock_count === 0 && stats.active_invoices === 0 && (
              <div className="bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300 p-4 rounded-xl flex items-start gap-3">
                <TrendingUp className="w-5 h-5 shrink-0 mt-0.5 text-green-500" />
                <div>
                  <p className="font-semibold text-sm">All Clear</p>
                  <p className="text-xs mt-1 opacity-90">No alerts. Stock levels healthy and all invoices paid.</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Store Profile Settings Card */}
        <Card className="col-span-12 md:col-span-5 lg:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary-600 dark:text-primary-400">
              <Store className="w-5 h-5" /> Store Branding
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-500 mb-4">
              This information will be printed on your PDF Invoices.
            </p>
            <Input 
              label="Shop Name" 
              value={shopName} 
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. Acme Retail"
            />
            <Input 
              label="Phone Number" 
              value={shopPhone} 
              onChange={(e) => setShopPhone(e.target.value)}
              placeholder="e.g. +1 555-0100"
            />
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Store Address
              </label>
              <textarea 
                className="flex w-full rounded-md border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:text-white transition-shadow min-h-[80px]"
                value={shopAddress}
                onChange={(e) => setShopAddress(e.target.value)}
                placeholder="123 Market St..."
              />
            </div>
            <Button 
              className="w-full mt-2" 
              onClick={async () => {
                setSavingProfile(true);
                try {
                  await api.updateSettings({ shop_name: shopName, address: shopAddress, phone: shopPhone });
                  toast.success('Store profile updated');
                } catch(e) { toast.error('Failed to update profile'); }
                finally { setSavingProfile(false); }
              }}
              isLoading={savingProfile}
            >
              <Save className="w-4 h-4 mr-2" /> Save Profile
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
