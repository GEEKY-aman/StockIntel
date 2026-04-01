import React from 'react';
import { cn } from '../../lib/utils';
import { AlertCircle, CheckCircle2, Info, XCircle } from 'lucide-react';

interface AlertBannerProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
}

export const AlertBanner = React.forwardRef<HTMLDivElement, AlertBannerProps>(
  ({ className, variant = 'info', title, children, ...props }, ref) => {
    const variants = {
      info: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-900/50',
      success: 'bg-green-50 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-900/50',
      warning: 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-900/50',
      error: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-900/50',
    };

    const icons = {
      info: <Info className="h-5 w-5 text-blue-500 dark:text-blue-400" />,
      success: <CheckCircle2 className="h-5 w-5 text-green-500 dark:text-green-400" />,
      warning: <AlertCircle className="h-5 w-5 text-yellow-500 dark:text-yellow-400" />,
      error: <XCircle className="h-5 w-5 text-red-500 dark:text-red-400" />,
    };

    return (
      <div
        ref={ref}
        className={cn('relative w-full rounded-2xl border p-4 flex gap-3', variants[variant], className)}
        {...props}
      >
        <div className="flex-shrink-0 mt-0.5">{icons[variant]}</div>
        <div>
          {title && <h5 className="mb-1 font-medium leading-none tracking-tight">{title}</h5>}
          <div className="text-sm opacity-90">{children}</div>
        </div>
      </div>
    );
  }
);
AlertBanner.displayName = 'AlertBanner';
