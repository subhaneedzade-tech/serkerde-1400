function normalizeBaseUrl(raw: string | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/\/+$/, '');
}

const CONFIGURED_BACKEND = normalizeBaseUrl(
  import.meta.env.VITE_BACKEND_URL as string | undefined
);

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (!CONFIGURED_BACKEND) return cleanPath;
  return `${CONFIGURED_BACKEND}${cleanPath}`;
}

export function getWsUrl(): string {
  if (CONFIGURED_BACKEND) {
    try {
      const parsed = new URL(CONFIGURED_BACKEND);
      const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${wsProto}//${parsed.host}/ws`;
    } catch {
      // Fallback to same-origin below
    }
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}
