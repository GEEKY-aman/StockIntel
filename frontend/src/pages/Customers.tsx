import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Search, Mail, AlertTriangle, TrendingDown, Users as UsersIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import type { Customer } from '../lib/api';

export function Customers() {
  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCustomers = async () => {
    try {
      const data = await api.getCustomers();
      setCustomers(data);
    } catch (err: any) {
      console.error('Customers load error:', err);
      toast.error(`Customers Load Failed: ${err?.message || 'Check connection'}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleSendOffer = (name: string) => {
    toast.success(`"We Miss You" 15% discount offer sent to ${name}!`);
    setTimeout(() => {
      setCustomers(customers.map(c => c.name === name ? { ...c, risk: 'low' as const, riskReason: undefined } : c));
    }, 1500);
  };

  // Compute summary stats from live data (no hardcoding)
  const totalClients = customers.length;
  const atRiskCount = customers.filter(c => c.risk === 'high').length;
  const monitorCount = customers.filter(c => c.risk === 'medium').length;

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.contact.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
          <p className="text-gray-500">Manage client relationships and track retention.</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-gradient-to-br from-blue-50 to-white dark:from-blue-900/10 dark:to-gray-900 border-blue-100 dark:border-blue-900/30">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <UsersIcon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">Total Clients</h3>
            </div>
            <p className="text-3xl font-bold">{loading ? '—' : totalClients}</p>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-50 to-white dark:from-yellow-900/10 dark:to-gray-900 border-yellow-100 dark:border-yellow-900/30">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-yellow-100 dark:bg-yellow-900/40 flex items-center justify-center text-yellow-600 dark:text-yellow-400">
                <TrendingDown className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">Monitoring</h3>
            </div>
            <p className="text-3xl font-bold">{loading ? '—' : monitorCount}</p>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-white dark:from-red-900/10 dark:to-gray-900 border-red-100 dark:border-red-900/30">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center text-red-600 dark:text-red-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">At Risk</h3>
            </div>
            <p className="text-3xl font-bold text-red-600 dark:text-red-400">{loading ? '—' : atRiskCount}</p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="p-4 border-b border-gray-100 dark:border-gray-800">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search customers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Total Spend</TableHead>
              <TableHead>Last Order</TableHead>
              <TableHead>AI Retention Risk</TableHead>
              <TableHead className="text-right">Automation</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((customer) => (
              <TableRow key={customer.id} className={customer.risk === 'high' ? 'bg-red-50/30 dark:bg-red-900/5' : ''}>
                <TableCell>
                  <p className="font-medium text-gray-900 dark:text-gray-100">{customer.name}</p>
                  <p className="text-xs text-gray-500">{customer.contact}</p>
                </TableCell>
                <TableCell className="font-medium">₹{customer.spend.toLocaleString('en-IN')}</TableCell>
                <TableCell>{customer.lastOrder}</TableCell>
                <TableCell>
                  {customer.risk === 'low' && <Badge variant="success">Healthy</Badge>}
                  {customer.risk === 'medium' && <Badge variant="warning">Monitor</Badge>}
                  {customer.risk === 'high' && (
                    <div className="flex flex-col gap-1 items-start">
                      <Badge variant="error" className="animate-pulse flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> High Risk
                      </Badge>
                      <span className="text-[10px] text-red-600 dark:text-red-400 max-w-[150px] leading-tight flex-wrap">
                        {customer.riskReason}
                      </span>
                    </div>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {customer.risk === 'high' ? (
                    <Button size="sm" onClick={() => handleSendOffer(customer.name)} className="bg-red-600 hover:bg-red-700 text-white border-none shrink-0 shadow-md shadow-red-500/20">
                      <Mail className="w-4 h-4 mr-2" /> Send 15% Offer
                    </Button>
                  ) : (
                    <Button variant="ghost" size="sm" className="text-gray-400 shrink-0">
                      <Mail className="w-4 h-4" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
