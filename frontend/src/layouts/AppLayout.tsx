import { useState, useEffect } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { Loader } from '../components/ui/Loader';
import { setAuthContext } from '../lib/api';
import { IS_DEMO_MODE } from '../App';
import { motion, AnimatePresence } from 'framer-motion';

function ClerkAuthCheck({ children }: { children: React.ReactNode }) {
  const { isLoaded, userId } = useAuth();
  
  useEffect(() => {
    if (isLoaded) {
      setAuthContext(() => userId);
    }
  }, [isLoaded, userId]);

  if (!isLoaded) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900"><Loader className="w-8 h-8" /></div>;
  }

  if (!userId) {
    return <Navigate to="/sign-in" />;
  }

  return <>{children}</>;
}

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // If in Demo Mode (without Clerk), manually set an Auth context so backend doesn't 401
  useEffect(() => {
    if (IS_DEMO_MODE) {
      setAuthContext(() => 'demo_user');
      console.log('App running in DEMO_MODE: Injected demo_user identity');
    }
  }, []);

  const content = (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#0a0a0a] font-sans text-gray-900 dark:text-gray-50 relative overflow-hidden selection:bg-primary-500/30">
      {/* Ambient background meshes */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary-400/10 dark:bg-primary-500/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-400/10 dark:bg-blue-500/5 blur-[120px] rounded-full" />
      </div>

      <Sidebar />
      <div className="md:ml-[280px] flex flex-col min-h-screen transition-all relative z-10">
        <Navbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 p-4 md:p-8 w-full max-w-[1600px] mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, scale: 0.99, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.99, y: -10 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );

  return IS_DEMO_MODE ? content : <ClerkAuthCheck>{content}</ClerkAuthCheck>;
}

