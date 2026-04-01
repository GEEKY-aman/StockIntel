import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { api } from '../lib/api';
import type { RevenueDataPoint, StockDataPoint, StockForecast } from '../lib/api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, AlertTriangle, TrendingDown, ShieldCheck, Package, ArrowRight, Zap, BarChart3 } from 'lucide-react';

/** Format a number as ₹ for chart axis/tooltip. */
function formatINR(value: number): string {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
  return `₹${value}`;
}

const riskConfig = {
  critical: {
    color: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-50 dark:bg-red-900/20',
    border: 'border-red-200 dark:border-red-800',
    badge: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
    icon: AlertTriangle,
    label: 'Critical',
    barColor: '#ef4444',
  },
  warning: {
    color: 'text-yellow-600 dark:text-yellow-400',
    bg: 'bg-yellow-50 dark:bg-yellow-900/20',
    border: 'border-yellow-200 dark:border-yellow-800',
    badge: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
    icon: TrendingDown,
    label: 'Warning',
    barColor: '#f59e0b',
  },
  healthy: {
    color: 'text-green-600 dark:text-green-400',
    bg: 'bg-green-50 dark:bg-green-900/20',
    border: 'border-green-200 dark:border-green-800',
    badge: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
    icon: ShieldCheck,
    label: 'Healthy',
    barColor: '#22c55e',
  },
};

export function Analytics() {
  const [revenueData, setRevenueData] = useState<RevenueDataPoint[]>([]);
  const [stockData, setStockData] = useState<StockDataPoint[]>([]);
  const [forecasts, setForecasts] = useState<StockForecast[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedForecast, setSelectedForecast] = useState<StockForecast | null>(null);

  useEffect(() => {
    async function loadAnalytics() {
      try {
        console.log('Fetching analytics data...');
        const [revenue, stock, forecast] = await Promise.all([
          api.getRevenueAnalytics(),
          api.getStockAnalytics(),
          api.getStockForecast(),
        ]);
        console.log('Analytics data received:', { revenue, stock, forecast });
        
        setRevenueData(Array.isArray(revenue) ? revenue : []);
        setStockData(Array.isArray(stock) ? stock : []);
        setForecasts(Array.isArray(forecast) ? forecast : []);
      } catch (err: any) {
        console.error('Analytics load error:', err);
        const errMsg = err?.message || 'Check network connection or login.';
        toast.error(`Service Unavailable: ${errMsg}`);
      } finally {
        setLoading(false);
      }
    }
    loadAnalytics();
  }, []);

  // Compute summary stats
  const criticalCount = forecasts.filter(f => f.risk === 'critical').length;
  const warningCount = forecasts.filter(f => f.risk === 'warning').length;
  const healthyCount = forecasts.filter(f => f.risk === 'healthy').length;
  const totalSold = forecasts.reduce((sum, f) => sum + f.total_sold, 0);
  const avgDailyRate = forecasts.length > 0 
    ? forecasts.reduce((sum, f) => sum + f.daily_sell_rate, 0) / forecasts.length 
    : 0;

  // Build forecast chart data
  const forecastChartData = forecasts.map(f => ({
    name: f.product_name.length > 12 ? f.product_name.slice(0, 12) + '…' : f.product_name,
    days: Math.min(f.days_remaining, 90), // cap visual at 90
    stock: f.current_stock,
    fill: riskConfig[f.risk].barColor,
  }));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            Analytics & AI Forecast
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Business intelligence powered by real-time sales data.</p>
        </div>
        {!loading && forecasts.length > 0 && (
          <div className="flex items-center gap-2 text-sm">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${riskConfig.critical.badge}`}>
              <AlertTriangle className="w-3.5 h-3.5" /> {criticalCount} Critical
            </div>
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${riskConfig.warning.badge}`}>
              <TrendingDown className="w-3.5 h-3.5" /> {warningCount} Warning
            </div>
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${riskConfig.healthy.badge}`}>
              <ShieldCheck className="w-3.5 h-3.5" /> {healthyCount} Healthy
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="h-[300px] bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <>
          {/* ─── Summary Intelligence Cards ─────────────────────────── */}
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Units Sold', value: totalSold.toLocaleString(), icon: Package, accent: 'from-blue-500 to-cyan-500' },
              { label: 'Avg Daily Sell Rate', value: `${avgDailyRate.toFixed(1)} / day`, icon: Zap, accent: 'from-purple-500 to-pink-500' },
              { label: 'At-Risk Products', value: String(criticalCount + warningCount), icon: AlertTriangle, accent: 'from-red-500 to-orange-500' },
              { label: 'Healthy Products', value: String(healthyCount), icon: ShieldCheck, accent: 'from-green-500 to-emerald-500' },
            ].map((card) => (
              <motion.div key={card.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="overflow-hidden relative group">
                  <div className={`absolute inset-0 bg-gradient-to-br ${card.accent} opacity-[0.03] group-hover:opacity-[0.06] transition-opacity`} />
                  <CardContent className="p-5 relative z-10">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">{card.label}</span>
                      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${card.accent} flex items-center justify-center`}>
                        <card.icon className="w-4 h-4 text-white" />
                      </div>
                    </div>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{card.value}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* ─── Charts Row ────────────────────────────────────────── */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Revenue Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Revenue Overview (₹)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <defs>
                        <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={3} fill="url(#revenueGradient)" dot={{ r: 4, fill: '#4f46e5' }} />
                      <CartesianGrid stroke="#e5e7eb" strokeDasharray="5 5" vertical={false} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} tickFormatter={formatINR} />
                      <Tooltip
                        formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Revenue']}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', background: 'white' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Forecast Days Remaining Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-primary-500" /> AI Stockout Forecast
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full">
                  {forecastChartData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                      Add products and create invoices to generate AI forecasts.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={forecastChartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }} layout="vertical">
                        <CartesianGrid stroke="#e5e7eb" strokeDasharray="5 5" horizontal={false} />
                        <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} label={{ value: 'Days Remaining', position: 'insideBottom', offset: -5, fill: '#9ca3af', fontSize: 11 }} />
                        <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#6b7280' }} width={100} />
                        <Tooltip
                          cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                          formatter={(value: any) => [`${value} days`, 'Stock Runway']}
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', background: 'white' }}
                        />
                        <Bar dataKey="days" radius={[0, 6, 6, 0]} barSize={22}>
                          {forecastChartData.map((entry, index) => (
                            <rect key={index} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ─── AI Forecast Detail Table ──────────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-primary-500" /> 
                AI Stock Intelligence — Per-Product Analysis
              </CardTitle>
            </CardHeader>
            <CardContent>
              {forecasts.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <Brain className="w-12 h-12 mx-auto mb-4 opacity-30" />
                  <p className="text-lg font-medium">No products to analyze</p>
                  <p className="text-sm mt-1">Add products and process some invoices to activate the AI forecast engine.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {forecasts.map((forecast, idx) => {
                    const config = riskConfig[forecast.risk];
                    const IconComponent = config.icon;
                    const isExpanded = selectedForecast?.product_id === forecast.product_id;

                    return (
                      <motion.div
                        key={forecast.product_id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                      >
                        <button
                          onClick={() => setSelectedForecast(isExpanded ? null : forecast)}
                          className={`w-full text-left rounded-xl border ${config.border} ${config.bg} p-4 transition-all hover:shadow-md group`}
                        >
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${config.badge}`}>
                                <IconComponent className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-gray-900 dark:text-white truncate">{forecast.product_name}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                  {forecast.current_stock} units in stock · {forecast.daily_sell_rate}/day sell rate
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-4 shrink-0">
                              <div className="text-right hidden sm:block">
                                <p className={`text-lg font-bold ${config.color}`}>
                                  {forecast.days_remaining > 90 ? '90+' : Math.round(forecast.days_remaining)} days
                                </p>
                                <p className="text-xs text-gray-500">until stockout</p>
                              </div>
                              <span className={`text-xs font-bold uppercase px-3 py-1 rounded-full ${config.badge}`}>
                                {config.label}
                              </span>
                              <ArrowRight className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                            </div>
                          </div>

                          {/* Expandable detail */}
                          <AnimatePresence>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 grid grid-cols-2 sm:grid-cols-4 gap-4">
                                  <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase">Current Stock</p>
                                    <p className="text-lg font-bold text-gray-900 dark:text-white">{forecast.current_stock}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase">Total Sold</p>
                                    <p className="text-lg font-bold text-gray-900 dark:text-white">{forecast.total_sold}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase">Daily Rate</p>
                                    <p className="text-lg font-bold text-gray-900 dark:text-white">{forecast.daily_sell_rate}/day</p>
                                  </div>
                                  <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase">Days Left</p>
                                    <p className={`text-lg font-bold ${config.color}`}>{Math.round(forecast.days_remaining)}</p>
                                  </div>
                                </div>
                                <div className="mt-4 p-3 rounded-lg bg-white/50 dark:bg-gray-800/50">
                                  <p className="text-sm flex items-start gap-2">
                                    <Brain className="w-4 h-4 mt-0.5 text-primary-500 shrink-0" />
                                    <span className="font-medium text-gray-700 dark:text-gray-300">{forecast.recommendation}</span>
                                  </p>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </button>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* ─── Stock Levels Chart ────────────────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle>Stock Levels by Product</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                {stockData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                    No products found. Add products to see stock data.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stockData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }} layout="vertical">
                      <CartesianGrid stroke="#e5e7eb" strokeDasharray="5 5" horizontal={false} />
                      <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                      <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} width={120} />
                      <Tooltip
                        cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', background: 'white' }}
                      />
                      <Bar dataKey="count" fill="#4f46e5" radius={[0, 4, 4, 0]} barSize={24} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
