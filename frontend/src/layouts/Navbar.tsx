import { UserButton } from '@clerk/clerk-react';
import { Menu, Bell } from 'lucide-react';
import { IS_DEMO_MODE } from '../App';

export function Navbar({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="h-16 border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md flex items-center justify-between px-4 md:px-8 z-10 sticky top-0">
      <div className="flex items-center gap-4">
        <button onClick={onMenuClick} className="md:hidden p-2 text-gray-600 dark:text-gray-300">
          <Menu className="w-6 h-6" />
        </button>
      </div>
      <div className="flex items-center gap-4">
        <button className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 relative transition-colors cursor-pointer rounded-full hover:bg-gray-50 dark:hover:bg-gray-800">
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-white dark:border-gray-900"></span>
        </button>
        <div className="h-8 w-8 rounded-full border border-gray-200 dark:border-gray-700 overflow-hidden bg-gray-100 flex items-center justify-center">
          {IS_DEMO_MODE ? (
            <div className="w-full h-full bg-primary-600 text-white flex items-center justify-center font-medium">A</div>
          ) : (
            <UserButton afterSignOutUrl="/sign-in" appearance={{
              elements: { userButtonAvatarBox: "w-8 h-8" }
            }} />
          )}
        </div>
      </div>
    </header>
  );
}
