import { useCallback, useEffect, useRef, useState } from 'react';

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: (options?: FullscreenOptions) => Promise<void> | void;
}

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export async function lockLandscapeOrientation(): Promise<void> {
  if (typeof window === 'undefined' || !window.matchMedia('(pointer: coarse)').matches) return;
  try {
    const orient = window.screen?.orientation;
    if (orient && typeof orient.lock === 'function') {
      await orient.lock('landscape');
    }
  } catch {
    // Some browsers/iOS Safari do not allow orientation lock outside fullscreen
  }
}

export async function requestImmersiveFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  if (doc.fullscreenElement || doc.webkitFullscreenElement) {
    await lockLandscapeOrientation();
    return true;
  }
  const el = document.documentElement as FullscreenElement;
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen({ navigationUI: 'hide' });
      await lockLandscapeOrientation();
      return true;
    }
    if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen({ navigationUI: 'hide' });
      await lockLandscapeOrientation();
      return true;
    }
  } catch {
    // Some mobile webviews / iframes block programmatic fullscreen
  }
  return false;
}

export async function exitImmersiveFullscreen(): Promise<void> {
  if (typeof document === 'undefined') return;
  const doc = document as FullscreenDocument;
  try {
    if (doc.fullscreenElement && doc.exitFullscreen) {
      await doc.exitFullscreen();
    } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore exit failures
  }
}

export function useFullscreenGuard(active: boolean, onBackPress: () => void) {
  const userExitedRef = useRef(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => {
      const doc = document as FullscreenDocument;
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement) || isRunningStandalone());
    };
    sync();
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  // On Android / touch devices, auto-hide the navigation bar on first tap once in-game
  useEffect(() => {
    if (!active || isRunningStandalone()) return;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (!isTouch) return;
    const onFirstTap = () => {
      const doc = document as FullscreenDocument;
      if (userExitedRef.current || doc.fullscreenElement || doc.webkitFullscreenElement) return;
      void requestImmersiveFullscreen();
    };
    window.addEventListener('pointerdown', onFirstTap, { once: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstTap);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Guard Android Back button / edge swipe while inside the game
  useEffect(() => {
    if (!active) return;
    try {
      window.history.pushState({ serkerdeGuard: true }, '');
    } catch {
      return;
    }
    const handlePopState = () => {
      onBackPress();
      try {
        window.history.pushState({ serkerdeGuard: true }, '');
      } catch {
        // Ignore history restrictions
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [active, onBackPress]);

  const enterFullscreen = useCallback(() => {
    userExitedRef.current = false;
    void requestImmersiveFullscreen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleFullscreen = useCallback(() => {
    const doc = document as FullscreenDocument;
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      userExitedRef.current = true;
      void exitImmersiveFullscreen();
    } else {
      userExitedRef.current = false;
      void requestImmersiveFullscreen();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    isFullscreen,
    enterFullscreen,
    toggleFullscreen,
  };
}
