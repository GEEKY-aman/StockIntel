import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, FileText, BarChart3, Users } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'framer-motion';

export function Sidebar() {
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Products', path: '/products', icon: Package },
    { name: 'Customers', path: '/customers', icon: Users },
    { name: 'Billing', path: '/billing', icon: FileText },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
  ];

  return (
    <div className="w-64 h-[calc(100vh-2rem)] hidden md:flex flex-col fixed top-4 left-4 z-40 bg-white/70 dark:bg-gray-900/60 backdrop-blur-2xl border border-white/40 dark:border-gray-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.12)] rounded-3xl overflow-hidden">
      <div className="p-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl shadow-lg shadow-primary-500/30 flex items-center justify-center">
            <Package className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 tracking-tight">
            StockIntel
          </span>
        </div>
      </div>
      
      <div className="flex-1 px-4 py-2 space-y-2 relative">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
          return (
            <Link
              key={item.name}
              to={item.path}
              className={cn(
                'relative flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold transition-all duration-300 group overflow-hidden',
                isActive 
                  ? 'text-primary-700 dark:text-primary-300' 
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
              )}
            >
              {isActive && (
                <motion.div 
                  layoutId="sidebar-active"
                  className="absolute inset-0 bg-white dark:bg-white/10 shadow-sm border border-gray-100 dark:border-white/5 rounded-xl -z-10"
                  initial={false}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <item.icon className={cn("w-5 h-5 z-10 transition-colors drop-shadow-sm", isActive ? "text-primary-600 dark:text-primary-400" : "group-hover:text-gray-600 dark:group-hover:text-gray-300")} />
              <span className="z-10">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
