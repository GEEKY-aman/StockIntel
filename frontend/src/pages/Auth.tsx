import { SignIn, SignUp } from '@clerk/clerk-react';
import { IS_DEMO_MODE } from '../App';
import { Button } from '../components/ui/Button';
import { Link } from 'react-router-dom';

function DemoFallback({ title }: { title: string }) {
  return (
    <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 text-center space-y-6">
      <div className="mx-auto w-12 h-12 bg-primary-100 dark:bg-primary-900/40 rounded-full flex items-center justify-center mb-4">
        <span className="text-xl font-bold text-primary-600 dark:text-primary-400">🔒</span>
      </div>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{title} (Demo Mode)</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        The actual Clerk Authentication components are securely integrated, but require a valid <code className="bg-gray-100 dark:bg-gray-900 px-1 py-0.5 rounded text-primary-600">VITE_CLERK_PUBLISHABLE_KEY</code> in your <code className="bg-gray-100 dark:bg-gray-900 px-1 py-0.5 rounded text-primary-600">.env</code> file to run.
      </p>
      <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
        <Link to="/dashboard">
          <Button className="w-full">Skip straight to Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}

export function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
      <div className="w-full max-w-md flex flex-col items-center gap-8">
        <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-2">Welcome Back</h1>
            <p className="text-gray-500 dark:text-gray-400">Sign in to your StockIntel account</p>
        </div>
        {IS_DEMO_MODE ? <DemoFallback title="Sign In" /> : (
          <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" appearance={{
            elements: { card: "shadow-sm border border-gray-200 dark:border-gray-800 rounded-2xl" }
          }}/>
        )}
      </div>
    </div>
  );
}

export function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
      <div className="w-full max-w-md flex flex-col items-center gap-8">
        <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-2">Create Account</h1>
            <p className="text-gray-500 dark:text-gray-400">Join StockIntel today</p>
        </div>
        {IS_DEMO_MODE ? <DemoFallback title="Sign Up" /> : (
          <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" appearance={{
            elements: { card: "shadow-sm border border-gray-200 dark:border-gray-800 rounded-2xl" }
          }}/>
        )}
      </div>
    </div>
  );
}
