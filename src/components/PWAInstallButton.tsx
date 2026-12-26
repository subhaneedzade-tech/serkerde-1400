import { useState } from 'react';
import { Download, Maximize2, Smartphone } from 'lucide-react';
import { requestImmersiveFullscreen } from '../hooks/useFullscreenGuard';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowAndroidGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border font-semibold transition-colors cursor-pointer ${
          isInstallable
            ? 'border-emerald-400/45 bg-emerald-700/85 text-white hover:bg-emerald-600'
            : 'border-amber-300/35 bg-[#1b150f] text-amber-100 hover:bg-[#2a2016]'
        } ${compact ? 'h-8 px-3 text-[11px]' : 'min-h-[40px] w-full px-3 text-xs'}`}
      >
        {isInstallable ? (
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Smartphone className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
        )}
        <span>Android-də tam ekran quraşdır</span>
      </button>

      {showAndroidGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4"
          onClick={() => setShowAndroidGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-xl border border-emerald-400/40 bg-[#1c1610] p-5 text-left shadow-2xl"
          >
            <h3
              className="text-sm font-semibold text-amber-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Android tam ekran rejimi
            </h3>
            <p className="mt-2.5 text-xs leading-relaxed text-amber-100/85">
              1. Chrome-da sağ yuxarıdakı <strong>⋮</strong> (3 nöqtə) menyusuna toxun.
              <br />
              2. <strong>Tətbiqi quraşdır</strong> və ya <strong>Ana ekrana əlavə et</strong> seç.
              <br />
              3. Ana ekrandan açdıqda altdakı <strong>geri / ev / çıxma düymələri</strong> və brauzer çubuğu tam gizlənəcək.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  void requestImmersiveFullscreen();
                  setShowAndroidGuide(false);
                }}
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>İndi tam ekran aç</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAndroidGuide(false)}
                className="flex h-9 w-full items-center justify-center rounded-lg border border-amber-300/20 bg-[#140f0a] text-xs font-medium text-amber-200 hover:bg-[#261c13] cursor-pointer"
              >
                Bağla
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
