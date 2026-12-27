import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import 'flag-icons/css/flag-icons.min.css';
import App from './App.tsx';
import './index.css';

// Clean up any stale dev-mode service worker left by earlier PWA devOptions
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => regs.forEach((r) => void r.unregister()))
    .catch(() => {});
  if ('caches' in window) {
    caches
      .keys()
      .then((keys) => keys.forEach((k) => void caches.delete(k)))
      .catch(() => {});
  }
}

interface ErrorBoundaryState {
  error: Error | null;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App runtime error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-dvh w-screen items-center justify-center bg-[#091826] p-6 text-slate-100">
          <div className="w-full max-w-md rounded-xl border border-rose-400/35 bg-[#0b1f33] p-5 shadow-2xl">
            <h1 className="text-base font-semibold text-rose-200">
              Xəta baş verdi
            </h1>
            <p className="mt-2 break-words text-xs leading-relaxed text-slate-300">
              {this.state.error.message || 'Naməlum xəta'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-emerald-600 px-4 text-xs font-medium text-white transition-colors hover:bg-emerald-500 cursor-pointer"
            >
              Yenidən yüklə
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
