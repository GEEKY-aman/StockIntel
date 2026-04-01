import { Loader2 } from 'lucide-react';

export function Loader({ className }: { className?: string }) {
  return (
    <div className="flex items-center justify-center p-4">
      <Loader2 className={`h-6 w-6 animate-spin text-primary-600 ${className || ''}`} />
    </div>
  );
}

export function SkeletonLoader({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-xl bg-gray-200 dark:bg-gray-700 ${className || 'h-8 w-full'}`} />
  );
}
